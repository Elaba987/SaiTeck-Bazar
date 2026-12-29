import { signOut } from 'firebase/auth';
import { auth } from './firebase';
import { h, marca } from './dom';

/** Barra superior y contenido, igual para el administrador y los vendedores. */
export function marco(rol: string, correo: string, enlaces: HTMLElement[], contenido: HTMLElement): HTMLElement {
  return h('div', { class: 'panel' },
    h('header', {}, marca(),
      enlaces.length > 0 && h('nav', { 'aria-label': 'Panel' }, ...enlaces),
      h('div', { class: 'cuenta' }, h('div', {}, h('b', {}, rol), h('small', {}, correo)),
        h('button', { class: 'bt linea', type: 'button', click: () => signOut(auth) }, 'Cerrar sesión'))),
    contenido);
}

export function encabezado(titulo: string, texto: string, accion?: HTMLElement): HTMLElement {
  return h('div', { class: 'saludo' }, h('div', {}, h('h1', {}, titulo), h('p', {}, texto)), accion ?? null);
}

interface Cifra<T> {
  titulo: string;
  incluye: (x: T) => boolean;
}

/** Botones con un total cada uno. Al tocarlos filtran la lista. */
export function cifras<T>(opciones: Cifra<T>[], alCambiar: () => void): { caja: HTMLElement; aplicar: (lista: T[]) => T[] } {
  let elegida = opciones[0]!;
  const botones = opciones.map((opcion) => {
    const numero = h('strong', {}, '–');
    const boton = h('button', {
      type: 'button', 'aria-pressed': String(opcion === elegida),
      click: () => {
        elegida = opcion;
        botones.forEach((t) => t.boton.setAttribute('aria-pressed', String(t.opcion === elegida)));
        alCambiar();
      },
    }, h('span', {}, opcion.titulo), numero);
    return { opcion, numero, boton };
  });
  return {
    caja: h('div', { class: 'filtros', role: 'group', 'aria-label': 'Filtrar la lista' }, ...botones.map((t) => t.boton)),
    aplicar(lista) {
      for (const t of botones) t.numero.textContent = String(lista.filter(t.opcion.incluye).length);
      return lista.filter(elegida.incluye);
    },
  };
}
