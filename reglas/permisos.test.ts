import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type Firestore } from 'firebase/firestore';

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
    await setDoc(doc(db, 'admins', 'rodrigo'), {});
    await alta(db, 'lupita', 'lupita');
    await alta(db, 'pausada', 'pausada', { activo: false });
  });
});

test('el administrador da de alta, suspende y cambia enlaces', async () => {
  const db = como('rodrigo');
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
  const db = como('rodrigo');
  await assertFails(alta(db, 'nueva', 'lupita'));
  await assertFails(updateDoc(doc(db, 'negocios', 'pausada'), { enlace: 'lupita' }));
  await assertFails(updateDoc(doc(db, 'negocios', 'pausada'), { enlace: 'no-existe' }));
});

test('rechaza enlaces y datos que no son válidos', async () => {
  const db = como('rodrigo');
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
  await assertFails(getDoc(doc(db, 'admins', 'rodrigo')));
});
