import { cambiarCategoria, crearCategoria, eliminarCategoria, type Categoria } from '../catalogo';
import { avisar, campo, h, icono, type Icono } from '../dom';
import { Aviso } from '../errores';
import { abrirVentana, confirmar, formulario } from '../formulario';
import { encabezado } from '../marco';
import type { Catalogo, Seccion } from './vendedor';

const ICONOS: [Icono, string][] = [
  ['etiqueta', 'Etiqueta'], ['ropa', 'Ropa'], ['calzado', 'Calzado'], ['joyas', 'Joyas'], ['belleza', 'Belleza'], ['comida', 'Comida'],
  ['pan', 'Pan'], ['hogar', 'Hogar'], ['plantas', 'Plantas'], ['tecnologia', 'Tecnología'], ['juguetes', 'Juguetes'], ['regalos', 'Regalos'],
];

function ventanaCategoria(catalogo: Catalogo, categoria?: Categoria): void {
  abrirVentana(categoria ? 'Editar categoría' : 'Nueva categoría', (cerrar) => {
    const nombre = campo('Nombre', { value: categoria?.nombre ?? '', maxlength: '40', autocomplete: 'off' });
    const iconos = h('fieldset', {}, h('legend', {}, 'Icono'), h('div', { class: 'iconos' }, ...ICONOS.map(([clave, texto]) =>
      h('label', { title: texto }, h('input', { type: 'radio', name: 'icono', value: clave, checked: clave === (categoria?.icono ?? 'etiqueta'), 'aria-label': texto }), icono(clave)))));
    return formulario(categoria ? 'Guardar cambios' : 'Crear categoría', [nombre.caja, iconos], async () => {
      const datos = {
        nombre: nombre.entrada.value.trim(),
        icono: iconos.querySelector<HTMLInputElement>('input:checked')!.value as Icono,
      };
      if (!datos.nombre) throw new Aviso('Escribe el nombre de la categoría.');
      if (catalogo.categorias?.some((c) => c.id !== categoria?.id && c.nombre.toLowerCase() === datos.nombre.toLowerCase())) {
        throw new Aviso('Ya tienes una categoría con ese nombre.');
      }
      if (categoria) await cambiarCategoria(catalogo.uid, categoria.id, datos);
      else await crearCategoria(catalogo.uid, datos.nombre, datos.icono);
      cerrar();
      avisar(`La categoría ${datos.nombre} quedó guardada.`);
    });
  });
}

export function seccionCategorias(catalogo: Catalogo): Seccion {
  const lista = h('ul', { class: 'categorias' });
  const mensaje = h('p', { class: 'mensaje', role: 'status' }, 'Cargando categorías…');

  function tarjeta(c: Categoria): HTMLElement {
    const usadaEn = catalogo.productos!.filter((p) => p.categorias.includes(c.id));
    const cuenta = `${usadaEn.length} ${usadaEn.length === 1 ? 'producto' : 'productos'}`;
    const accion = (dibujo: Icono, texto: string, hacer: () => void) =>
      h('button', { class: 'redondo', type: 'button', title: texto, 'aria-label': `${texto}: ${c.nombre}`, click: hacer }, icono(dibujo));
    return h('li', {}, h('span', { class: 'inicial' }, icono(c.icono)), h('div', {}, h('b', {}, c.nombre), h('small', {}, cuenta)),
      accion('editar', 'Editar', () => ventanaCategoria(catalogo, c)),
      accion('borrar', 'Eliminar', () => confirmar(`¿Eliminar ${c.nombre}?`,
        usadaEn.length ? `Está en ${cuenta}. Los productos se conservan, solo dejan de estar en esta categoría.` : 'Ningún producto la usa.',
        'Eliminar', () => eliminarCategoria(catalogo.uid, c.id, usadaEn), `La categoría ${c.nombre} se eliminó.`)));
  }

  return {
    pintar() {
      if (!catalogo.categorias || !catalogo.productos) return;
      lista.replaceChildren(...catalogo.categorias.map(tarjeta));
      mensaje.textContent = catalogo.categorias.length ? '' : 'Todavía no tienes categorías. Sirven para ordenar tu catálogo.';
    },
    fallar: (texto) => { mensaje.textContent = texto; },
    caja: h('div', {},
      encabezado('Categorías', 'Agrupa tus productos para que sea fácil encontrarlos.',
        h('button', { class: 'bt', type: 'button', click: () => ventanaCategoria(catalogo) }, icono('mas'), 'Agregar categoría')),
      h('section', { class: 'vidrio lista' }, lista, mensaje)),
  };
}
