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
  apariencia: 'M12 3a9 9 0 1 0 0 18c2 0 2-1.5 1.5-2.5-.8-1.5.2-3 2-3H18a3 3 0 0 0 3-3C21 7 17 3 12 3ZM7.5 11h.01M11 7h.01M16 8.5h.01',
  grande: 'M4 4h16v16H4zM4 14h16',
  lista: 'M4 5h4v4H4zM4 15h4v4H4zM12 7h8M12 17h8',
  bolsa: 'M5 8h14l1 13H4zM9 11V7a3 3 0 0 1 6 0v4',
  facebook: 'M14 21v-8h3l.5-3.5H14V7.5c0-1 .5-1.5 1.5-1.5H18V3h-3c-3 0-4.5 1.5-4.5 4.5v2H8V13h2.5v8',
  instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM17 7h.01',
  menos: 'M5 12h14',
  reloj: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2',
  tiktok: 'M13 3v12.5a3.5 3.5 0 1 1-3.5-3.5M13 3c.3 3 2.5 5 5.5 5',
  ubicacion: 'M12 21c-4-4.5-7-7.5-7-11a7 7 0 0 1 14 0c0 3.5-3 6.5-7 11ZM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  whatsapp: 'M4 20l1.3-4A8.5 8.5 0 1 1 8.5 19zM9 9c0 3.5 2.5 6 6 6l1-1.5-2-1-1 .8a4 4 0 0 1-2.3-2.3l.8-1-1-2z',
  borrar: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  categorias: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  contacto: 'M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z',
  ocultar: 'M3 3l18 18M10 5.500A9 9 0 0 1 21 12a14 14 0 0 1-2.500 3.300M6.500 7A14 14 0 0 0 3 12a10 10 0 0 0 14 4.800',
  productos: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  ver: 'M2 12a11 11 0 0 1 20 0 11 11 0 0 1-20 0ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  etiqueta: 'M3 12V4h8l10 10-8 7zM7.500 8h.01',
  ropa: 'M8 3l4 3 4-3 6 5-3 4-2-1v10H7V11l-2 1-3-4z',
  calzado: 'M3 6c2 2 5 2 6 0l4 6c2 2 8 1 8 5v2H3z',
  joyas: 'M7 4h10l4 6-9 11L3 10zM3 10h18M9 10l3 11 3-11',
  belleza: 'M9 21V11h6v10zM10 11V6l4-3v8',
  comida: 'M6 3v7a2 2 0 0 0 4 0V3M8 12v9M17 3c-3 2-3 7-1 9h1zM17 12v9',
  pan: 'M4 11a4 4 0 0 1 3-6h10a4 4 0 0 1 3 6v8H4zM9 9v4M14 9v4',
  hogar: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
  plantas: 'M12 21V10M12 12C5 12 4 8 4 4c6 0 8 3 8 8ZM12 15c5 0 8-2 8-7-5 0-8 2-8 7Z',
  tecnologia: 'M7 2h10v20H7zM11 18h2',
  juguetes: 'M4 12h16v8H4zM8 12V7h8v5M12 7V3',
  regalos: 'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C7 7 7 2 10 3l2 4 2-4c3-1 3 4-2 4',
  buscar: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l5 5',
  copiar: 'M9 9h11v11H9zM5 15H4V4h11v1',
  correo: 'M3 5h18v14H3zM3 6l9 7 9-7',
  editar: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',
  mas: 'M12 5v14M5 12h14',
  pausa: 'M9 5v14M15 5v14',
  reanudar: 'M7 5l12 7-12 7z',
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
    h('img', { src: '/bazar.svg', alt: '', width: '44', height: '44' }),
    h('span', {}, 'Bazar', h('small', {}, 'de SaikiTeck')));
}

export function tarjetaCentral(...contenido: Hijo[]): HTMLElement {
  return h('main', { class: 'centro' }, marca(), h('div', { class: 'vidrio tarjeta' }, ...contenido));
}

export function campo(titulo: string, atributos: Atributos, ayuda?: string): { caja: HTMLElement; entrada: HTMLInputElement } {
  const entrada = h('input', { required: true, ...atributos });
  return { caja: h('label', {}, titulo, entrada, ayuda ? h('small', {}, ayuda) : null), entrada };
}

export function area(titulo: string, atributos: Atributos, valor = ''): { caja: HTMLElement; entrada: HTMLTextAreaElement } {
  const entrada = h('textarea', { rows: '3', ...atributos });
  entrada.value = valor;
  return { caja: h('label', {}, titulo, entrada), entrada };
}

let reloj: number | undefined;
export function avisar(texto: string): void {
  const el = document.getElementById('aviso')!;
  el.textContent = texto;
  el.className = 'si';
  clearTimeout(reloj);
  reloj = window.setTimeout(() => { el.className = ''; }, 5000);
}
