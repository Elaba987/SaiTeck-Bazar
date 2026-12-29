// Crea la cuenta de administrador en el Firebase simulado. No puede tocar el proyecto real.
const PROYECTO = 'demo-saikiteck-bazar';
const correo = 'admin@ejemplo.mx';
const contrasena = 'bazar-local';

process.loadEnvFile('.env.development');

const r = await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROYECTO}/accounts`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
  body: JSON.stringify({ localId: process.env.VITE_ADMIN_UID, email: correo, password: contrasena }),
});
if (!r.ok) throw new Error(`${r.status}: ${await r.text()}`);
console.log(`Administrador listo: ${correo} con contraseña ${contrasena}`);
