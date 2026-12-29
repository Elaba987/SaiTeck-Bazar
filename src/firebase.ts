import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { app, config, simulado } from './conexion';

function prepararAuth(a: Auth): Auth {
  a.languageCode = 'es';
  if (simulado) connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true });
  return a;
}

export const auth = prepararAuth(getAuth(app));
export const db = getFirestore(app);
if (simulado) connectFirestoreEmulator(db, '127.0.0.1', 8080);

/**
 * Crear una cuenta inicia sesión con ella. Esta conexión aparte evita que
 * el administrador pierda su propia sesión al dar de alta a un vendedor.
 */
export async function conAuthAparte<T>(tarea: (a: Auth) => Promise<T>): Promise<T> {
  const aparte = initializeApp(config, `alta-${Date.now()}`);
  try {
    return await tarea(prepararAuth(getAuth(aparte)));
  } finally {
    await deleteApp(aparte);
  }
}
