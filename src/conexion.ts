import { initializeApp, type FirebaseOptions } from 'firebase/app';

const env = import.meta.env;
export const simulado = !env.VITE_FIREBASE_PROJECT_ID;

export const config: FirebaseOptions = simulado
  ? { apiKey: 'simulado', projectId: 'demo-saikiteck-bazar' }
  : {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    };

export const app = initializeApp(config);
