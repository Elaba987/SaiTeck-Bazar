import type { Icono } from './dom';

// Las mismas claves están en firestore.rules; los colores y las letras, al inicio de estilos.css.
export const PALETAS = { rosa: 'Rosa mexicano', cielo: 'Cielo', menta: 'Menta', uva: 'Uva', mandarina: 'Mandarina', cacao: 'Cacao' };
export const LETRAS = { fiesta: 'Fiesta', sencilla: 'Sencilla', redonda: 'Redonda', elegante: 'Elegante', manuscrita: 'Manuscrita' };
export const ACOMODOS: Record<'cuadricula' | 'grande' | 'lista', { titulo: string; dibujo: Icono }> = {
  cuadricula: { titulo: 'Cuadrícula', dibujo: 'categorias' },
  grande: { titulo: 'Grande', dibujo: 'grande' },
  lista: { titulo: 'Lista', dibujo: 'lista' },
};

export interface Apariencia {
  paleta: keyof typeof PALETAS;
  letra: keyof typeof LETRAS;
  acomodo: keyof typeof ACOMODOS;
  descripcion: string;
}

/** La de un negocio que todavía no elige. */
export const APARIENCIA: Apariencia = { paleta: 'rosa', letra: 'fiesta', acomodo: 'cuadricula', descripcion: '' };

export function aplicarApariencia({ paleta, letra, acomodo }: Apariencia): void {
  Object.assign(document.documentElement.dataset, { paleta, letra, acomodo });
}

// La vista previa es el catálogo real dentro de un marco. El panel le manda lo que se va eligiendo, sin guardarlo.
const LISTO = 'catalogo-listo';

/** En el catálogo: avisa que ya abrió y se viste con lo que mande el panel. */
export function atenderVistaPrevia(vestir: (a: Apariencia) => void): void {
  if (window.parent === window) return;
  addEventListener('message', (e: MessageEvent<Apariencia>) => {
    if (e.origin === location.origin && e.source === window.parent) vestir(e.data);
  });
  window.parent.postMessage(LISTO, location.origin);
}

/** En el panel: devuelve la función que manda la apariencia al marco. */
export function controlarVistaPrevia(marco: HTMLIFrameElement, leer: () => Apariencia): () => void {
  const enviar = () => marco.contentWindow?.postMessage(leer(), location.origin);
  addEventListener('message', (e) => {
    if (e.origin === location.origin && e.source === marco.contentWindow && e.data === LISTO) enviar();
  });
  return enviar;
}
