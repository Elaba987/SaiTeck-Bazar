import { addDoc, arrayRemove, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import type { Apariencia } from './apariencia';
import type { Icono } from './dom';

export interface Ubicacion {
  nombre: string;
  direccion: string;
  mapa: string;
}

export interface Contacto {
  whatsapp: string;
  mensaje: string;
  telefono: string;
  horario: string;
  /** Solo el usuario, sin dirección. */
  instagram: string;
  facebook: string;
  tiktok: string;
  ubicaciones: Ubicacion[];
}

export interface DatosProducto {
  nombre: string;
  descripcion: string;
  /** null: precio a consultar. */
  precio: number | null;
  /** null: el vendedor no lleva la cuenta. */
  existencias: number | null;
  condicion: 'nuevo' | 'usado';
  visible: boolean;
  categorias: string[];
  etiquetas: string[];
  variantes: { tipo: string; valores: string[] }[];
}

export type Producto = DatosProducto & { id: string };

export interface Categoria {
  id: string;
  nombre: string;
  icono: Icono;
}

const productos = (uid: string) => collection(db, 'negocios', uid, 'productos');
const categorias = (uid: string) => collection(db, 'negocios', uid, 'categorias');

type Fallo = (error: unknown) => void;

export function escucharProductos(uid: string, alCambiar: (p: Producto[]) => void, alFallar: Fallo): () => void {
  return onSnapshot(query(productos(uid), orderBy('creado', 'desc')),
    (s) => alCambiar(s.docs.map((d) => ({ ...(d.data() as DatosProducto), id: d.id }))), alFallar);
}

export function escucharCategorias(uid: string, alCambiar: (c: Categoria[]) => void, alFallar: Fallo): () => void {
  return onSnapshot(categorias(uid), (s) => alCambiar(
    s.docs.map((d) => ({ ...(d.data() as Omit<Categoria, 'id'>), id: d.id })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  ), alFallar);
}

export async function crearProducto(uid: string, datos: DatosProducto): Promise<void> {
  await addDoc(productos(uid), { ...datos, creado: serverTimestamp() });
}

export function cambiarProducto(uid: string, id: string, datos: Partial<DatosProducto>): Promise<void> {
  return updateDoc(doc(productos(uid), id), datos);
}

/** La copia nace oculta para poder ajustarla antes de mostrarla. */
export function duplicarProducto(uid: string, { id: _, ...datos }: Producto): Promise<void> {
  const { nombre, descripcion, precio, existencias, condicion, categorias: c, etiquetas, variantes } = datos;
  return crearProducto(uid, {
    nombre: `${nombre.slice(0, 72)} (copia)`, descripcion, precio, existencias, condicion, categorias: c, etiquetas, variantes, visible: false,
  });
}

export function eliminarProducto(uid: string, id: string): Promise<void> {
  return deleteDoc(doc(productos(uid), id));
}

export async function crearCategoria(uid: string, nombre: string, icono: Icono): Promise<string> {
  return (await addDoc(categorias(uid), { nombre, icono, creado: serverTimestamp() })).id;
}

export function cambiarCategoria(uid: string, id: string, datos: { nombre: string; icono: Icono }): Promise<void> {
  return updateDoc(doc(categorias(uid), id), datos);
}

/** La quita también de sus productos. Va por tandas porque Firestore limita cada una a 500 cambios. */
export async function eliminarCategoria(uid: string, id: string, usadaEn: Producto[]): Promise<void> {
  for (let i = 0; i < usadaEn.length; i += 400) {
    const lote = writeBatch(db);
    for (const p of usadaEn.slice(i, i + 400)) lote.update(doc(productos(uid), p.id), { categorias: arrayRemove(id) });
    await lote.commit();
  }
  await deleteDoc(doc(categorias(uid), id));
}

export function guardarContacto(uid: string, contacto: Contacto): Promise<void> {
  return updateDoc(doc(db, 'negocios', uid), { contacto });
}

export function guardarApariencia(uid: string, apariencia: Apariencia): Promise<void> {
  return updateDoc(doc(db, 'negocios', uid), { apariencia });
}
