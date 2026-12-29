import { onAuthStateChanged } from 'firebase/auth';
import { h, tarjetaCentral } from './dom';
import { explicar } from './errores';
import { auth } from './firebase';
import { paginaAcceso } from './paginas/acceso';
import { paginaAdmin } from './paginas/admin';
import { paginaVendedor } from './paginas/vendedor';
import { esAdmin, miNegocio } from './vendedores';

/** Todo lo que vive en /admin: acceso, administrador y vendedores. */
export function abrirPanel(app: HTMLElement): void {
  let salirDePagina: (() => void) | undefined;
  function mostrar(pagina: Node, alSalir?: () => void): void {
    salirDePagina?.();
    salirDePagina = alSalir;
    document.querySelectorAll('dialog').forEach((d) => d.remove());
    app.replaceChildren(pagina);
  }

  onAuthStateChanged(auth, async (usuario) => {
    if (!usuario) return mostrar(paginaAcceso());
    try {
      const admin = await esAdmin(usuario.uid);
      const negocio = admin ? null : await miNegocio(usuario.uid);
      // La sesión pudo cambiar mientras llegaba la respuesta.
      if (auth.currentUser?.uid !== usuario.uid) return;
      const { pagina, alSalir } = admin ? paginaAdmin(usuario.email ?? '') : paginaVendedor(usuario.uid, usuario.email ?? '', negocio);
      mostrar(pagina, alSalir);
    } catch (error) {
      mostrar(tarjetaCentral(h('h1', {}, 'No pudimos abrir tu panel'), h('p', { role: 'alert' }, explicar(error)),
        h('button', { class: 'bt ancho', type: 'button', click: () => location.reload() }, 'Intentar de nuevo')));
    }
  });
}
