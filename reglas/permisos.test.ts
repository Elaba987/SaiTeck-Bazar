import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { arrayRemove, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type Firestore } from 'firebase/firestore';

const uidEn = (archivo: string) => /^VITE_ADMIN_UID=(.+)$/m.exec(readFileSync(archivo, 'utf8'))?.[1] ?? '';
const ADMIN = uidEn('.env.production');

let entorno: RulesTestEnvironment;
const como = (uid: string) => entorno.authenticatedContext(uid).firestore() as unknown as Firestore;
const visitante = () => entorno.unauthenticatedContext().firestore() as unknown as Firestore;
const negocio = (enlace: string, activo = true) => ({ nombre: 'Negocio', giro: 'Ropa', enlace, activo, creado: serverTimestamp() });

function alta(db: Firestore, uid: string, enlace: string, extra: object = {}): Promise<void> {
  const lote = writeBatch(db);
  lote.set(doc(db, 'enlaces', enlace), { uid });
  lote.set(doc(db, 'vendedores', uid), { correo: `${uid}@ejemplo.mx`, creado: serverTimestamp() });
  lote.set(doc(db, 'negocios', uid), { ...negocio(enlace), ...extra });
  return lote.commit();
}

beforeAll(async () => {
  entorno = await initializeTestEnvironment({
    projectId: 'demo-saikiteck-bazar',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
afterAll(() => entorno.cleanup());
beforeEach(async () => {
  await entorno.clearFirestore();
  await entorno.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore() as unknown as Firestore;
    await alta(db, 'lupita', 'lupita');
    await alta(db, 'pausada', 'pausada', { activo: false });
  });
});

test('la página y las reglas reconocen al mismo administrador', () => {
  expect(ADMIN).not.toBe('');
  expect(uidEn('.env.development')).toBe(ADMIN);
  expect(readFileSync('firestore.rules', 'utf8')).toContain(`request.auth.uid == '${ADMIN}'`);
});

test('el administrador da de alta, suspende y cambia enlaces', async () => {
  const db = como(ADMIN);
  await assertSucceeds(alta(db, 'nueva', 'nueva'));
  await assertSucceeds(updateDoc(doc(db, 'negocios', 'nueva'), { activo: false }));
  const lote = writeBatch(db);
  lote.set(doc(db, 'enlaces', 'otro-enlace'), { uid: 'nueva' });
  lote.update(doc(db, 'negocios', 'nueva'), { enlace: 'otro-enlace' });
  await assertSucceeds(lote.commit());
  await assertSucceeds(getDocs(collection(db, 'vendedores')));
  await assertSucceeds(getDocs(collection(db, 'negocios')));
});

test('ni el administrador puede quitarle el enlace a otro negocio', async () => {
  const db = como(ADMIN);
  await assertFails(alta(db, 'nueva', 'lupita'));
  await assertFails(updateDoc(doc(db, 'negocios', 'pausada'), { enlace: 'lupita' }));
  await assertFails(updateDoc(doc(db, 'negocios', 'pausada'), { enlace: 'no-existe' }));
});

test('rechaza enlaces y datos que no son válidos', async () => {
  const db = como(ADMIN);
  await assertFails(alta(db, 'nueva', 'admin'));
  await assertFails(alta(db, 'nueva', 'Con Espacios'));
  await assertFails(alta(db, 'nueva', 'nueva', { nombre: '' }));
  await assertFails(alta(db, 'nueva', 'nueva', { otroCampo: 1 }));
});

test('una cuenta no habilitada no puede publicar ni hacerse administradora', async () => {
  const db = como('intrusa');
  await assertFails(alta(db, 'intrusa', 'intrusa'));
  await assertFails(setDoc(doc(db, 'enlaces', 'intrusa'), { uid: 'intrusa' }));
  await assertFails(setDoc(doc(db, 'vendedores', 'intrusa'), { correo: 'a@b.mx', creado: serverTimestamp() }));
  await assertFails(setDoc(doc(db, 'negocios', 'intrusa'), negocio('lupita')));
  await assertFails(setDoc(doc(db, 'admins', 'intrusa'), {}));
});

test('un vendedor no toca lo ajeno ni su propio estado', async () => {
  const db = como('lupita');
  await assertFails(updateDoc(doc(db, 'negocios', 'pausada'), { nombre: 'Otro' }));
  await assertFails(getDoc(doc(db, 'vendedores', 'pausada')));
  await assertFails(getDocs(collection(db, 'vendedores')));
  await assertFails(deleteDoc(doc(db, 'enlaces', 'pausada')));
  await assertFails(updateDoc(doc(como('pausada'), 'negocios', 'pausada'), { activo: true }));
  await assertSucceeds(getDoc(doc(db, 'vendedores', 'lupita')));
  await assertSucceeds(getDoc(doc(como('pausada'), 'negocios', 'pausada')));
});

test('quien visita solo ve negocios activos y nunca correos', async () => {
  const db = visitante();
  await assertSucceeds(getDoc(doc(db, 'negocios', 'lupita')));
  await assertSucceeds(getDoc(doc(db, 'enlaces', 'lupita')));
  const activos = await assertSucceeds(getDocs(query(collection(db, 'negocios'), where('activo', '==', true))));
  expect(activos.docs.map((d) => d.id)).toEqual(['lupita']);
  await assertFails(getDocs(collection(db, 'negocios')));
  await assertFails(getDoc(doc(db, 'negocios', 'pausada')));
  await assertFails(getDoc(doc(db, 'vendedores', 'lupita')));
  await assertFails(getDoc(doc(db, 'vendedores', ADMIN)));
});

const producto = (extra: object = {}) => ({
  nombre: 'Vestido', descripcion: '', precio: 250, existencias: 3, condicion: 'nuevo', visible: true,
  categorias: ['ropa'], etiquetas: ['Oferta'], variantes: [{ tipo: 'Talla', valores: ['S', 'M'] }], creado: serverTimestamp(), ...extra,
});
const contacto = (extra: object = {}) => ({
  whatsapp: '522311234567', mensaje: '', telefono: '', horario: '', instagram: 'lupita', facebook: '', tiktok: '',
  ubicaciones: [{ nombre: 'Centro', direccion: 'Calle 1', mapa: 'https://maps.app.goo.gl/x' }], ...extra,
});
const productos = (db: Firestore, uid: string) => collection(db, 'negocios', uid, 'productos');

test('un vendedor activo maneja sus productos, categorías y contacto', async () => {
  const db = como('lupita');
  const p = doc(productos(db, 'lupita'), 'p1');
  await assertSucceeds(setDoc(p, producto()));
  await assertSucceeds(updateDoc(p, { precio: null, existencias: null, visible: false }));
  await assertSucceeds(setDoc(doc(db, 'negocios/lupita/categorias/ropa'), { nombre: 'Ropa', icono: 'ropa', creado: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(db, 'negocios', 'lupita'), { contacto: contacto() }));
  await assertSucceeds(deleteDoc(p));
  await assertSucceeds(updateDoc(doc(como(ADMIN), 'negocios', 'lupita'), { activo: false }));
});

test('un vendedor no toca productos ajenos y uno suspendido no cambia nada', async () => {
  await assertFails(setDoc(doc(productos(como('lupita'), 'pausada'), 'p1'), producto()));
  await assertFails(setDoc(doc(productos(como('pausada'), 'pausada'), 'p1'), producto()));
  await assertFails(updateDoc(doc(como('pausada'), 'negocios', 'pausada'), { contacto: contacto() }));
  await assertFails(updateDoc(doc(como('lupita'), 'negocios', 'pausada'), { contacto: contacto() }));
  await assertFails(updateDoc(doc(como('lupita'), 'negocios', 'lupita'), { contacto: contacto(), nombre: 'Otro' }));
  await assertFails(setDoc(doc(productos(visitante(), 'lupita'), 'p1'), producto()));
});

test('rechaza productos y contactos con datos que no son válidos', async () => {
  const db = como('lupita');
  for (const malo of [{ nombre: '' }, { precio: -1 }, { precio: '250' }, { existencias: 1.5 }, { condicion: 'roto' }, { variantes: [{ tipo: 'Talla', valores: [] }] }, { extra: 1 }]) {
    await assertFails(setDoc(doc(productos(db, 'lupita'), 'p1'), producto(malo)));
  }
  for (const malo of [{ whatsapp: '123' }, { instagram: '"><img' }, { ubicaciones: [{ nombre: '', direccion: 'Calle 1', mapa: 'javascript:alert(1)' }] }]) {
    await assertFails(updateDoc(doc(db, 'negocios', 'lupita'), { contacto: contacto(malo) }));
  }
});

test('un vendedor cambia solo la apariencia de su catálogo, con opciones que existen', async () => {
  const db = como('lupita');
  const apariencia = { paleta: 'cielo', letra: 'redonda', acomodo: 'lista', descripcion: 'Pan de horno de leña' };
  const guardar = (quien: Firestore, uid: string, extra: object = {}) => updateDoc(doc(quien, 'negocios', uid), { apariencia: { ...apariencia, ...extra } });
  await assertSucceeds(guardar(db, 'lupita'));
  await assertSucceeds(updateDoc(doc(db, 'negocios', 'lupita'), { contacto: contacto() }));
  await assertSucceeds(updateDoc(doc(como(ADMIN), 'negocios', 'lupita'), { nombre: 'Doña Lupita' }));
  for (const malo of [{ paleta: 'negra' }, { letra: '"><style>' }, { acomodo: '' }, { descripcion: 'x'.repeat(301) }, { otro: 1 }]) await assertFails(guardar(db, 'lupita', malo));
  await assertFails(guardar(db, 'pausada'));
  await assertFails(guardar(como('pausada'), 'pausada'));
  await assertFails(guardar(visitante(), 'lupita'));
});

test('quien visita solo ve productos visibles de negocios activos', async () => {
  await entorno.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore() as unknown as Firestore;
    for (const uid of ['lupita', 'pausada']) {
      await setDoc(doc(productos(db, uid), 'visible'), producto());
      await setDoc(doc(productos(db, uid), 'oculto'), producto({ visible: false }));
    }
  });
  const db = visitante();
  const visibles = (uid: string) => query(productos(db, uid), where('visible', '==', true));
  expect((await assertSucceeds(getDocs(visibles('lupita')))).size).toBe(1);
  await assertFails(getDocs(productos(db, 'lupita')));
  await assertFails(getDoc(doc(productos(db, 'lupita'), 'oculto')));
  await assertFails(getDocs(visibles('pausada')));
});

test('eliminar una categoría la quita de muchos productos a la vez', async () => {
  const db = como('lupita');
  const alta = writeBatch(db);
  for (let i = 0; i < 60; i++) alta.set(doc(productos(db, 'lupita'), `p${i}`), producto());
  await assertSucceeds(alta.commit());
  const baja = writeBatch(db);
  for (let i = 0; i < 60; i++) baja.update(doc(productos(db, 'lupita'), `p${i}`), { categorias: arrayRemove('ropa') });
  baja.delete(doc(db, 'negocios/lupita/categorias/ropa'));
  await assertSucceeds(baja.commit());
});
