type Hijo = Node | string | null | false;
type Atributos = Record<string, string | boolean | ((evento: never) => void)>;

/**
 * Crea un elemento. Los textos siempre entran como texto, nunca como HTML,
 * así que lo que escriba un vendedor no puede ejecutar código.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  atributos: Atributos = {},
  ...hijos: Hijo[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (typeof valor === 'function') el.addEventListener(nombre, valor as EventListener);
    else if (typeof valor === 'boolean') el.toggleAttribute(nombre, valor);
    else el.setAttribute(nombre, valor);
  }
  el.append(...hijos.filter((x) => x !== null && x !== false));
  return el;
}

const TRAZOS = {
  buscar: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l5 5',
  copiar: 'M9 9h11v11H9zM5 15H4V4h11v1',
  correo: 'M3 5h18v14H3zM3 6l9 7 9-7',
  editar: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',
  mas: 'M12 5v14M5 12h14',
  pausa: 'M9 5v14M15 5v14',
  reanudar: 'M7 5l12 7-12 7z',
  salir: 'M10 4H4v16h6M15 8l4 4-4 4M19 12H9',
  tienda: 'M4 11v9h16v-9M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z',
  vendedores: 'M9 5a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7ZM2 20a7 7 0 0 1 14 0M16 5a3.500 3.500 0 0 1 0 7M18 14a7 7 0 0 1 4 6',
};
export type Icono = keyof typeof TRAZOS;

export function icono(nombre: Icono): SVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  const trazo = document.createElementNS(NS, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icono');
  svg.setAttribute('aria-hidden', 'true');
  trazo.setAttribute('d', TRAZOS[nombre]);
  svg.append(trazo);
  return svg;
}

export function marca(): HTMLElement {
  return h('a', { class: 'marca', href: '/' },
    h('span', { class: 'sello' }, h('img', { src: '/bazar.svg', alt: '', width: '34', height: '34' })),
    h('span', {}, 'Bazar', h('small', {}, 'de SaikiTeck')));
}

export function tarjetaCentral(...contenido: Hijo[]): HTMLElement {
  return h('main', { class: 'centro' }, h('div', { class: 'vidrio tarjeta' }, marca(), ...contenido));
}

export function campo(titulo: string, atributos: Atributos, ayuda?: string): { caja: HTMLElement; entrada: HTMLInputElement } {
  const entrada = h('input', { required: true, ...atributos });
  return { caja: h('label', {}, titulo, entrada, ayuda ? h('small', {}, ayuda) : null), entrada };
}

let reloj: number | undefined;
export function avisar(texto: string): void {
  const el = document.getElementById('aviso')!;
  el.textContent = texto;
  el.className = 'si';
  clearTimeout(reloj);
  reloj = window.setTimeout(() => { el.className = ''; }, 5000);
}
