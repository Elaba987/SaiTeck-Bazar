import { APARIENCIA } from '../apariencia';
import { h, icono, marca } from '../dom';
import { filtros } from '../filtros';
import type { FichaPublica } from '../publico';
import { sinAcentos } from '../textos';

const claveDeGiro = (giro: string) => sinAcentos(giro.trim());

function tarjeta(n: FichaPublica): HTMLElement {
  const { paleta, letra, descripcion } = n.apariencia ?? APARIENCIA;
  const lugar = n.contacto?.ubicaciones[0]?.direccion;
  return h('li', { 'data-paleta': paleta, 'data-letra': letra },
    h('div', { class: 'toldo' }),
    h('div', { class: 'texto' },
      h('h2', {}, h('a', { class: 'abrir', href: `/${n.enlace}` }, n.nombre)),
      h('p', { class: 'giro' }, n.giro),
      descripcion !== '' && h('p', { class: 'resumen' }, descripcion),
      !!lugar && h('p', { class: 'lugar' }, icono('ubicacion'), h('span', {}, lugar))));
}

export function paginaPortada(negocios: FichaPublica[]): HTMLElement {
  // El giro se escribe a mano: "Ropa" y "ropa" son el mismo filtro. Primero los que tienen más puestos.
  const giros = new Map<string, { titulo: string; cuantos: number }>();
  for (const { giro } of negocios) {
    const clave = claveDeGiro(giro);
    giros.set(clave, { titulo: giros.get(clave)?.titulo ?? giro.trim(), cuantos: (giros.get(clave)?.cuantos ?? 0) + 1 });
  }
  const opciones = [...giros].sort(([, a], [, b]) => b.cuantos - a.cuantos || a.titulo.localeCompare(b.titulo, 'es'))
    .map(([clave, { titulo }]) => ({ clave, titulo }));

  const lista = h('ul', { class: 'puestos' });
  const mensaje = h('p', { class: 'mensaje', role: 'status' });
  const buscar = h('input', { type: 'search', placeholder: 'Busca un negocio, giro o lugar', 'aria-label': 'Buscar negocio', input: () => pintar() });
  const porGiro = filtros('Giros', 'Todos', opciones.length > 1 ? opciones.slice(0, 10) : [], () => pintar());

  function pintar(): void {
    const texto = sinAcentos(buscar.value.trim());
    const visibles = negocios.filter((n) => (!porGiro.elegido() || claveDeGiro(n.giro) === porGiro.elegido())
      && sinAcentos([n.nombre, n.giro, n.apariencia?.descripcion, ...(n.contacto?.ubicaciones ?? []).flatMap((u) => [u.nombre, u.direccion])].join(' ')).includes(texto));
    lista.replaceChildren(...visibles.map(tarjeta));
    mensaje.textContent = visibles.length ? ''
      : negocios.length ? 'Ningún negocio coincide con tu búsqueda.' : 'Estamos montando los primeros puestos. Vuelve pronto.';
  }
  pintar();

  return h('div', { class: 'panel portada' },
    h('header', {}, marca(), h('a', { class: 'bt linea', href: '/admin' }, 'Soy vendedor')),
    h('main', {},
      h('div', { class: 'saludo' }, h('div', {}, h('h1', {}, 'Pásale al bazar'),
        h('p', {}, 'Recorre los puestos, arma tu pedido y envíalo por WhatsApp.'))),
      negocios.length > 0 && h('div', { class: 'explorar' },
        h('div', { class: 'buscador' }, icono('buscar'), buscar), porGiro.caja),
      lista, mensaje));
}
