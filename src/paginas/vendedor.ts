import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { h, marca } from '../dom';
import type { Negocio } from '../vendedores';

export function paginaVendedor(negocio: Negocio | null): HTMLElement {
  const [titulo, texto] = !negocio
    ? ['Tu cuenta no está habilitada', 'Escribe a SaikiTeck para abrir tu puesto en el bazar.']
    : !negocio.activo
      ? [`${negocio.nombre} está en pausa`, 'Tu catálogo no se muestra por ahora. Escribe a SaikiTeck para reactivarlo.']
      : [`Hola, ${negocio.nombre}`, 'Tu cuenta está lista. Muy pronto podrás subir aquí tus productos.'];
  return h('main', { class: 'centro' }, marca(), h('h1', {}, titulo), h('p', {}, texto),
    h('button', { class: 'bt claro', type: 'button', click: () => signOut(auth) }, 'Cerrar sesión'));
}
