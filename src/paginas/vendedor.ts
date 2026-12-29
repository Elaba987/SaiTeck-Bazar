import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { escucharCategorias, escucharProductos, type Categoria, type Producto } from '../catalogo';
import { h, icono, tarjetaCentral, type Icono } from '../dom';
import { explicar } from '../errores';
import { marco } from '../marco';
import type { Negocio } from '../vendedores';
import { seccionApariencia } from './vendedor-apariencia';
import { seccionCategorias } from './vendedor-categorias';
import { seccionContacto } from './vendedor-contacto';
import { seccionProductos } from './vendedor-productos';

/** Lo que comparten las secciones. Cada una se vuelve a pintar cuando cambia. */
export interface Catalogo {
  uid: string;
  productos: Producto[] | undefined;
  categorias: Categoria[] | undefined;
}

export interface Seccion {
  caja: HTMLElement;
  /** Cada vez que se abre la sección. */
  alMostrar?: () => void;
  pintar?: () => void;
  fallar?: (mensaje: string) => void;
}

function sinPanel(titulo: string, texto: string): HTMLElement {
  return tarjetaCentral(h('h1', {}, titulo), h('p', {}, texto),
    h('button', { class: 'bt claro ancho', type: 'button', click: () => signOut(auth) }, 'Cerrar sesión'));
}

export function paginaVendedor(uid: string, correo: string, negocio: Negocio | null): { pagina: HTMLElement; alSalir?: () => void } {
  if (!negocio) return { pagina: sinPanel('Tu cuenta no está habilitada', 'Escribe a SaikiTeck para abrir tu puesto en el bazar.') };
  if (!negocio.activo) {
    return { pagina: sinPanel(`${negocio.nombre} está en pausa`, 'Tu catálogo no se muestra por ahora. Escribe a SaikiTeck para reactivarlo.') };
  }

  const catalogo: Catalogo = { uid, productos: undefined, categorias: undefined };
  const secciones: { clave: string; titulo: string; dibujo: Icono; seccion: Seccion }[] = [
    { clave: 'productos', titulo: 'Productos', dibujo: 'productos', seccion: seccionProductos(catalogo, negocio.enlace) },
    { clave: 'categorias', titulo: 'Categorías', dibujo: 'categorias', seccion: seccionCategorias(catalogo) },
    { clave: 'contacto', titulo: 'Contacto', dibujo: 'contacto', seccion: seccionContacto(uid, negocio.contacto) },
    { clave: 'apariencia', titulo: 'Apariencia', dibujo: 'apariencia', seccion: seccionApariencia(uid, negocio.enlace, negocio.apariencia) },
  ];
  const enlaces = secciones.map((s) => h('a', { href: `#${s.clave}` }, icono(s.dibujo), s.titulo));

  // Las secciones se ocultan sin destruirse: no se pierde lo escrito al cambiar de una a otra.
  function elegir(): void {
    const actual = secciones.find((s) => `#${s.clave}` === location.hash) ?? secciones[0]!;
    secciones.forEach((s, i) => {
      s.seccion.caja.hidden = s !== actual;
      if (s === actual) enlaces[i]!.setAttribute('aria-current', 'page');
      else enlaces[i]!.removeAttribute('aria-current');
    });
    actual.seccion.alMostrar?.();
    window.scrollTo(0, 0);
  }
  addEventListener('hashchange', elegir);
  elegir();

  const pintar = () => secciones.forEach((s) => s.seccion.pintar?.());
  const fallar = (error: unknown) => secciones.forEach((s) => s.seccion.fallar?.(explicar(error)));
  const bajas = [
    escucharProductos(uid, (p) => { catalogo.productos = p; pintar(); }, fallar),
    escucharCategorias(uid, (c) => { catalogo.categorias = c; pintar(); }, fallar),
    () => removeEventListener('hashchange', elegir),
  ];

  return {
    pagina: marco(negocio.nombre, correo, enlaces, h('main', {}, ...secciones.map((s) => s.seccion.caja))),
    alSalir: () => bajas.forEach((baja) => baja()),
  };
}
