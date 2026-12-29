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

export function marca(): HTMLElement {
  return h('a', { class: 'marca', href: '/' },
    h('img', { src: '/bazar.svg', alt: '', width: '44', height: '44' }),
    h('span', {}, 'Bazar', h('small', {}, 'de SaikiTeck')));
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
