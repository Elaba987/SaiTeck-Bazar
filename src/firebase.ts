import { deleteApp, initializeApp, type FirebaseOptions } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

const env = import.meta.env;
const simulado = !env.VITE_FIREBASE_PROJECT_ID;

const config: FirebaseOptions = simulado
  ? { apiKey: 'simulado', projectId: 'demo-saikiteck-bazar' }
  : {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    };

function prepararAuth(a: Auth): Auth {
  a.languageCode = 'es';
  if (simulado) connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true });
  return a;
}

const app = initializeApp(config);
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
