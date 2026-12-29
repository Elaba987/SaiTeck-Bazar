import { h } from './dom';

/** Botones para filtrar una lista. El primero siempre es "Todo" y su clave es ''. */
export function filtros(nombre: string, todo: string, opciones: { clave: string; titulo: string }[], alCambiar: () => void): { caja: HTMLElement; elegido: () => string } {
  let elegida = '';
  const botones = [{ clave: '', titulo: todo }, ...opciones].map(({ clave, titulo }) => {
    const boton = h('button', {
      type: 'button', 'aria-pressed': String(!clave),
      click: () => {
        elegida = clave;
        botones.forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
        alCambiar();
      },
    }, titulo);
    return boton;
  });
  return { caja: h('div', { class: 'filtros', role: 'group', 'aria-label': nombre, hidden: !opciones.length }, ...botones), elegido: () => elegida };
}
