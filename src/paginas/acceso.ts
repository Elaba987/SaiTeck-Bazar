import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import { campo, h, tarjetaCentral } from '../dom';
import { formulario } from '../formulario';
import { enviarCorreoDeContrasena } from '../vendedores';

export function paginaAcceso(): HTMLElement {
  const tarjeta = h('section', { class: 'acceso' });
  const enlace = (texto: string, ir: () => void) => h('button', { class: 'txt', type: 'button', click: ir }, texto);

  function entrar(correoPrevio = ''): void {
    const correo = campo('Correo', { type: 'email', autocomplete: 'username', value: correoPrevio });
    const clave = campo('Contraseña', { type: 'password', autocomplete: 'current-password' });
    tarjeta.replaceChildren(
      h('h1', {}, 'Entra a tu panel'),
      h('p', {}, 'Usa el correo con el que te dimos de alta.'),
      formulario('Entrar', [correo.caja, clave.caja], async () => {
        await signInWithEmailAndPassword(auth, correo.entrada.value.trim(), clave.entrada.value);
      }),
      enlace('Olvidé mi contraseña', () => recuperar(correo.entrada.value)),
    );
  }

  function recuperar(correoPrevio: string): void {
    const correo = campo('Correo', { type: 'email', autocomplete: 'username', value: correoPrevio });
    tarjeta.replaceChildren(
      h('h1', {}, 'Recupera tu contraseña'),
      h('p', {}, 'Te enviaremos un enlace para elegir otra.'),
      formulario('Enviar correo', [correo.caja], async () => {
        const destino = correo.entrada.value.trim();
        await enviarCorreoDeContrasena(destino);
        tarjeta.replaceChildren(
          h('h1', {}, 'Revisa tu correo'),
          h('p', {}, `Si ${destino} tiene una cuenta, recibirás un mensaje para elegir otra contraseña.`),
          enlace('Volver a entrar', () => entrar(destino)),
        );
      }),
      enlace('Volver a entrar', () => entrar(correo.entrada.value)),
    );
  }

  entrar();
  return tarjetaCentral(tarjeta);
}
