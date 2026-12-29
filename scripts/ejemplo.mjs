// Crea la cuenta de administrador en el Firebase simulado. No puede tocar el proyecto real.
const PROYECTO = 'demo-saikiteck-bazar';
const correo = 'admin@ejemplo.mx';
const contrasena = 'bazar-local';

async function pedir(url, cuerpo, metodo = 'POST') {
  const r = await fetch(url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify(cuerpo),
  });
  if (!r.ok) throw new Error(`${r.status}: ${await r.text()}`);
  return r.json();
}

const { localId } = await pedir(
  'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=simulado',
  { email: correo, password: contrasena },
);
await pedir(
  `http://127.0.0.1:8080/v1/projects/${PROYECTO}/databases/(default)/documents/admins/${localId}`,
  { fields: {} },
  'PATCH',
);
console.log(`Administrador listo: ${correo} con contraseña ${contrasena}`);
