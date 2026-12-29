import { ACOMODOS, APARIENCIA, controlarVistaPrevia, LETRAS, PALETAS, type Apariencia } from '../apariencia';
import { guardarApariencia } from '../catalogo';
import { area, avisar, h, icono } from '../dom';
import { formulario } from '../formulario';
import { encabezado } from '../marco';
import type { Seccion } from './vendedor';

export function seccionApariencia(uid: string, enlace: string, actual: Apariencia = APARIENCIA): Seccion {
  function grupo<K extends string>(titulo: string, nombre: string, claves: K[], elegida: K, contenido: (clave: K) => Node[]): { caja: HTMLElement; leer: () => K } {
    const caja = h('section', { class: 'vidrio grupo', role: 'radiogroup', 'aria-label': titulo }, h('h2', {}, titulo),
      h('div', { class: 'elecciones' }, ...claves.map((clave) => h('label', { class: 'eleccion' },
        h('input', { type: 'radio', name: nombre, value: clave, checked: clave === elegida }), ...contenido(clave)))));
    return { caja, leer: () => caja.querySelector<HTMLInputElement>('input:checked')!.value as K };
  }
  const claves = <T extends object>(opciones: T) => Object.keys(opciones) as (keyof T & string)[];

  const paleta = grupo('Colores', 'paleta', claves(PALETAS), actual.paleta,
    (c) => [h('span', { class: 'color', 'data-paleta': c }), h('span', {}, PALETAS[c])]);
  const letra = grupo('Letra de los títulos', 'letra', claves(LETRAS), actual.letra,
    (c) => [h('span', { class: 'letra', 'data-letra': c }, LETRAS[c])]);
  const acomodo = grupo('Acomodo de los productos', 'acomodo', claves(ACOMODOS), actual.acomodo,
    (c) => [icono(ACOMODOS[c].dibujo), h('span', {}, ACOMODOS[c].titulo)]);
  const descripcion = area('Cuenta en pocas palabras qué hace especial a tu negocio (opcional)',
    { maxlength: '300', placeholder: 'Ropa hecha a mano en Teziutlán desde 1998.' }, actual.descripcion);

  const leer = (): Apariencia => ({
    paleta: paleta.leer(), letra: letra.leer(), acomodo: acomodo.leer(), descripcion: descripcion.entrada.value.trim(),
  });
  const marco = h('iframe', { title: 'Vista previa de tu catálogo' });
  const enviar = controlarVistaPrevia(marco, leer);

  const forma = formulario('Guardar apariencia', [
    paleta.caja, letra.caja, acomodo.caja,
    h('section', { class: 'vidrio grupo' }, h('h2', {}, 'Presentación'), descripcion.caja),
  ], async () => {
    await guardarApariencia(uid, leer());
    avisar('Tu catálogo ya se ve así para tus clientes.');
  });
  forma.addEventListener('input', enviar);

  return {
    // Se abre de nuevo cada vez para mostrar los productos recién guardados.
    alMostrar: () => { marco.src = `/${enlace}`; },
    caja: h('div', {}, encabezado('Apariencia', 'Dale a tu catálogo la personalidad de tu negocio.'),
      h('div', { class: 'apariencia' }, forma,
        h('section', { class: 'vidrio vista' }, h('h2', {}, 'Así se verá en un celular'), marco))),
  };
}
