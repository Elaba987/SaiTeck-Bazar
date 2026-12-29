// Lectura del catálogo para quien compra. Usa la versión ligera de Firestore para que abra rápido en el celular.
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, where, type Timestamp } from 'firebase/firestore/lite';
import { app, simulado } from './conexion';
import type { Apariencia } from './apariencia';
import type { Categoria, Contacto, DatosProducto, Producto } from './catalogo';

const db = getFirestore(app);
if (simulado) connectFirestoreEmulator(db, '127.0.0.1', 8080);

/** Lo que cualquiera puede ver de un negocio activo. */
export interface FichaPublica {
  nombre: string;
  giro: string;
  enlace: string;
  contacto?: Contacto;
  apariencia?: Apariencia;
  creado: Timestamp;
}

export interface Puesto extends FichaPublica {
  uid: string;
  productos: Producto[];
  categorias: Categoria[];
}

/** Los negocios activos, del más nuevo al más antiguo. */
export async function listarNegocios(): Promise<FichaPublica[]> {
  const activos = await getDocs(query(collection(db, 'negocios'), where('activo', '==', true)));
  return activos.docs.map((d) => d.data() as FichaPublica).sort((a, b) => b.creado.toMillis() - a.creado.toMillis());
}

/** Devuelve null si el enlace no existe o el negocio está suspendido. */
export async function abrirPuesto(enlace: string): Promise<Puesto | null> {
  const destino = await getDoc(doc(db, 'enlaces', enlace));
  if (!destino.exists()) return null;
  const uid = destino.data().uid as string;
  try {
    const [negocio, productos, categorias] = await Promise.all([
      getDoc(doc(db, 'negocios', uid)),
      getDocs(query(collection(db, 'negocios', uid, 'productos'), where('visible', '==', true))),
      getDocs(collection(db, 'negocios', uid, 'categorias')),
    ]);
    if (!negocio.exists()) return null;
    const creado = (d: { data: () => object }) => (d.data() as { creado: Timestamp }).creado.toMillis();
    return {
      ...(negocio.data() as FichaPublica),
      uid,
      productos: [...productos.docs].sort((a, b) => creado(b) - creado(a)).map((d) => ({ ...(d.data() as DatosProducto), id: d.id })),
      categorias: categorias.docs.map((d) => ({ ...(d.data() as Omit<Categoria, 'id'>), id: d.id }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    };
  } catch (error) {
    // Las reglas no dejan leer nada de un negocio suspendido.
    if ((error as { code?: string }).code === 'permission-denied') return null;
    throw error;
  }
}
