const MENSAJES: Record<string, string> = {
  'auth/invalid-credential': 'El correo o la contraseña no coinciden.',
  'auth/user-not-found': 'El correo o la contraseña no coinciden.',
  'auth/wrong-password': 'El correo o la contraseña no coinciden.',
  'auth/invalid-email': 'Ese correo no parece válido. Revísalo.',
  'auth/user-disabled': 'Esta cuenta está deshabilitada.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese correo.',
  'auth/too-many-requests': 'Hubo demasiados intentos. Espera unos minutos.',
  'auth/network-request-failed': 'No hay conexión. Revisa tu internet e intenta de nuevo.',
  unavailable: 'No hay conexión. Revisa tu internet e intenta de nuevo.',
  'permission-denied': 'Tu cuenta no tiene permiso para hacer esto.',
};

/** Error cuyo mensaje ya está escrito para quien usa la aplicación. */
export class Aviso extends Error {}

export function explicar(error: unknown): string {
  if (error instanceof Aviso) return error.message;
  const codigo = (error as { code?: string } | null)?.code ?? '';
  const mensaje = MENSAJES[codigo];
  if (!mensaje) console.error(error);
  return mensaje ?? 'Algo salió mal y no se guardó. Intenta de nuevo.';
}
