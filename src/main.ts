import '@fontsource/shrikhand';
import '@fontsource-variable/outfit';
import './estilos.css';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { h, marca } from './dom';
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
        const { pagina, alSalir } = paginaAdmin();
        mostrar(pagina, alSalir);
      } else {
        mostrar(paginaVendedor(negocio));
      }
    } catch (error) {
      mostrar(h('main', { class: 'centro' }, h('p', { role: 'alert' }, explicar(error)),
        h('button', { class: 'bt', type: 'button', click: () => location.reload() }, 'Intentar de nuevo')));
    }
  });
} else {
  mostrar(h('main', { class: 'centro' }, marca(), h('h1', {}, 'Estamos montando los puestos'),
    h('p', {}, 'Muy pronto podrás recorrer aquí los negocios del bazar.'),
    h('a', { class: 'bt', href: '/admin' }, 'Soy vendedor')));
}
