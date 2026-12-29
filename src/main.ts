import '@fontsource/shrikhand';
import '@fontsource-variable/outfit';
import './estilos.css';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { h, tarjetaCentral } from './dom';
import { explicar } from './errores';
import { esAdmin, miNegocio } from './vendedores';
import { paginaAcceso } from './paginas/acceso';
import { paginaAdmin } from './paginas/admin';
import { paginaVendedor } from './paginas/vendedor';

const app = document.getElementById('app')!;
let salirDePagina: (() => void) | undefined;

function mostrar(pagina: Node, alSalir?: () => void): void {
  salirDePagina?.();
  salirDePagina = alSalir;
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  app.replaceChildren(pagina);
}

if (/^\/admin(\/|$)/.test(location.pathname)) {
  onAuthStateChanged(auth, async (usuario) => {
    if (!usuario) return mostrar(paginaAcceso());
    try {
      const admin = await esAdmin(usuario.uid);
      const negocio = admin ? null : await miNegocio(usuario.uid);
      // La sesión pudo cambiar mientras llegaba la respuesta.
      if (auth.currentUser?.uid !== usuario.uid) return;
      if (admin) {
        const { pagina, alSalir } = paginaAdmin(usuario.email ?? '');
        mostrar(pagina, alSalir);
      } else {
        const { pagina, alSalir } = paginaVendedor(usuario.uid, usuario.email ?? '', negocio);
        mostrar(pagina, alSalir);
      }
    } catch (error) {
      mostrar(tarjetaCentral(h('h1', {}, 'No pudimos abrir tu panel'), h('p', { role: 'alert' }, explicar(error)),
        h('button', { class: 'bt ancho', type: 'button', click: () => location.reload() }, 'Intentar de nuevo')));
    }
  });
} else {
  mostrar(tarjetaCentral(h('h1', {}, 'Estamos montando los puestos'),
    h('p', {}, 'Muy pronto podrás recorrer aquí los negocios del bazar.'),
    h('a', { class: 'bt ancho', href: '/admin' }, 'Soy vendedor')));
}
