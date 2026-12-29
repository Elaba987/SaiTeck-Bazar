import { createUserWithEmailAndPassword, deleteUser, sendPasswordResetEmail } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, serverTimestamp, updateDoc, writeBatch, type Timestamp } from 'firebase/firestore';
import { auth, conAuthAparte, db } from './firebase';
import { Aviso } from './errores';
import type { Apariencia } from './apariencia';
import type { Contacto } from './catalogo';

export interface Negocio {
  nombre: string;
  giro: string;
  enlace: string;
  activo: boolean;
  /** Falta un instante, mientras el servidor confirma el alta. */
  creado: Timestamp | null;
  contacto?: Contacto;
  apariencia?: Apariencia;
}

export interface Vendedor extends Negocio {
  uid: string;
  correo: string;
}

export type Alta = Pick<Vendedor, 'nombre' | 'giro' | 'enlace' | 'correo'>;

const enlaceRef = (enlace: string) => doc(db, 'enlaces', enlace);
const negocioRef = (uid: string) => doc(db, 'negocios', uid);

/** Solo decide qué panel se muestra. Los permisos están en firestore.rules. */
export function esAdmin(uid: string): boolean {
  return uid === import.meta.env.VITE_ADMIN_UID;
}

export async function miNegocio(uid: string): Promise<Negocio | null> {
  return ((await getDoc(negocioRef(uid))).data() as Negocio | undefined) ?? null;
}

/** Avisa cada vez que cambia la lista. Devuelve la función que deja de escuchar. */
export function escucharVendedores(alCambiar: (v: Vendedor[]) => void, alFallar: (e: unknown) => void): () => void {
  let correos: Map<string, string> | undefined;
  let negocios: Map<string, Negocio> | undefined;
  const avisar = () => {
    if (!correos || !negocios) return;
    const lista: Vendedor[] = [];
    for (const [uid, n] of negocios) lista.push({ ...n, uid, correo: correos.get(uid) ?? '' });
    alCambiar(lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
  };
  const bajas = [
    onSnapshot(collection(db, 'vendedores'), (s) => {
      correos = new Map(s.docs.map((d) => [d.id, d.data().correo as string]));
      avisar();
    }, alFallar),
    onSnapshot(collection(db, 'negocios'), (s) => {
      negocios = new Map(s.docs.map((d) => [d.id, d.data() as Negocio]));
      avisar();
    }, alFallar),
  ];
  return () => bajas.forEach((baja) => baja());
}

const ENLACE_OCUPADO = 'Ese enlace ya lo tiene otro negocio. Elige otro.';

/** Crea la cuenta y la ficha. Si la ficha falla, borra la cuenta para poder reintentar con el mismo correo. */
export async function darDeAlta({ nombre, giro, enlace, correo }: Alta): Promise<void> {
  if ((await getDoc(enlaceRef(enlace))).exists()) throw new Aviso(ENLACE_OCUPADO);
  await conAuthAparte(async (aparte) => {
    // Nadie conoce esta contraseña: el vendedor elige la suya desde el correo.
    const { user } = await createUserWithEmailAndPassword(aparte, correo, `${crypto.randomUUID()}Aa1!`);
    try {
      const lote = writeBatch(db);
      lote.set(enlaceRef(enlace), { uid: user.uid });
      lote.set(doc(db, 'vendedores', user.uid), { correo, creado: serverTimestamp() });
      lote.set(negocioRef(user.uid), { nombre, giro, enlace, activo: true, creado: serverTimestamp() });
      await lote.commit();
    } catch (error) {
      await deleteUser(user);
      throw error;
    }
  });
}

export function enviarCorreoDeContrasena(correo: string): Promise<void> {
  return sendPasswordResetEmail(auth, correo);
}

export function cambiarEstado(uid: string, activo: boolean): Promise<void> {
  return updateDoc(negocioRef(uid), { activo });
}

/** El enlace anterior se conserva y sigue llevando al mismo negocio. */
export async function cambiarEnlace(uid: string, enlace: string): Promise<void> {
  const actual = await getDoc(enlaceRef(enlace));
  if (actual.exists() && actual.data().uid !== uid) throw new Aviso(ENLACE_OCUPADO);
  const lote = writeBatch(db);
  if (!actual.exists()) lote.set(enlaceRef(enlace), { uid });
  lote.update(negocioRef(uid), { enlace });
  await lote.commit();
}
