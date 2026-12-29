import { cambiarProducto, crearCategoria, crearProducto, duplicarProducto, eliminarProducto, type DatosProducto, type Producto } from '../catalogo';
import { area, avisar, campo, h, icono, type Icono } from '../dom';
import { aEnlace } from '../enlace';
import { Aviso, explicar } from '../errores';
import { abrirVentana, confirmar, formulario, intentar } from '../formulario';
import { cifras, encabezado } from '../marco';
import { pesos, separarLista, sinAcentos } from '../textos';
import type { Catalogo, Seccion } from './vendedor';

const TIPOS = ['Talla', 'Color', 'Material', 'Modelo', 'Capacidad', 'Voltaje', 'Sabor', 'Tamaño', 'Estilo', 'Peso', 'Acabado'];
const MAX_VARIANTES = 5;

function leerNumero(entrada: HTMLInputElement): number | null {
  return entrada.value.trim() === '' ? null : entrada.valueAsNumber;
}

function editorDeVariantes(iniciales: DatosProducto['variantes']): { caja: HTMLElement; leer: () => DatosProducto['variantes'] } {
  const filas = h('div', { class: 'variantes' });
  const agregar = h('button', { class: 'bt claro chico', type: 'button', click: () => { nueva(); revisar(); } }, icono('mas'), 'Agregar variante');
  const revisar = () => { agregar.hidden = filas.childElementCount >= MAX_VARIANTES; };

  function nueva(tipo = '', valores: string[] = []): void {
    const fila = h('div', { class: 'variante' },
      campo('Tipo', { value: tipo, list: 'tipos', maxlength: '30', placeholder: 'Talla', autocomplete: 'off', required: false }).caja,
      campo('Valores, separados por coma', { value: valores.join(', '), maxlength: '500', placeholder: 'S, M, L', autocomplete: 'off', required: false }).caja,
      h('button', { class: 'redondo', type: 'button', title: 'Quitar variante', 'aria-label': 'Quitar variante', click: () => { fila.remove(); revisar(); } }, icono('borrar')));
    filas.append(fila);
  }
  iniciales.forEach((v) => nueva(v.tipo, v.valores));
  revisar();

  return {
    caja: h('fieldset', {}, h('legend', {}, 'Variantes'), h('datalist', { id: 'tipos' }, ...TIPOS.map((t) => h('option', { value: t }))), filas, agregar),
    leer() {
      return [...filas.children].flatMap((fila) => {
        const [tipo, valores] = [...fila.querySelectorAll('input')].map((x) => x.value.trim());
        const lista = separarLista(valores ?? '');
        if (!tipo && !lista.length) return [];
        if (!tipo || !lista.length) throw new Aviso('Completa el tipo y los valores de cada variante, o quítala.');
        if (lista.length > 30) throw new Aviso('Cada variante admite hasta 30 valores.');
        return [{ tipo, valores: lista }];
      });
    },
  };
}

function selectorDeCategorias(catalogo: Catalogo, iniciales: string[]): { caja: HTMLElement; leer: () => string[] } {
  const opciones = h('div', { class: 'opciones' });
  const agregar = (id: string, nombre: string, marcada: boolean) =>
    opciones.append(h('label', { class: 'opcion' }, h('input', { type: 'checkbox', value: id, checked: marcada }), h('span', {}, nombre)));
  catalogo.categorias?.forEach((c) => agregar(c.id, c.nombre, iniciales.includes(c.id)));

  const nueva = h('input', { type: 'text', maxlength: '40', placeholder: 'Nueva categoría', 'aria-label': 'Nueva categoría', autocomplete: 'off' });
  async function crear(): Promise<void> {
    const nombre = nueva.value.trim();
    if (!nombre) return;
    const existente = catalogo.categorias?.find((c) => aEnlace(c.nombre) === aEnlace(nombre) && c.nombre.toLowerCase() === nombre.toLowerCase());
    nueva.value = '';
    if (existente) {
      opciones.querySelector<HTMLInputElement>(`input[value="${CSS.escape(existente.id)}"]`)!.checked = true;
      return;
    }
    try {
      agregar(await crearCategoria(catalogo.uid, nombre, 'etiqueta'), nombre, true);
    } catch (error) {
      nueva.value = nombre;
      avisar(explicar(error));
    }
  }
  nueva.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    void crear();
  });

  return {
    caja: h('fieldset', {}, h('legend', {}, 'Categorías'), opciones,
      h('div', { class: 'junto' }, nueva, h('button', { class: 'bt claro', type: 'button', click: () => void crear() }, 'Crear'))),
    leer: () => [...opciones.querySelectorAll<HTMLInputElement>('input:checked')].map((x) => x.value),
  };
}

function ventanaProducto(catalogo: Catalogo, producto?: Producto): void {
  abrirVentana(producto ? 'Editar producto' : 'Nuevo producto', (cerrar) => {
    const nombre = campo('Nombre', { value: producto?.nombre ?? '', maxlength: '80', autocomplete: 'off' });
    const descripcion = area('Descripción', { maxlength: '1000' }, producto?.descripcion);
    const precio = campo('Precio en pesos', { type: 'number', min: '0', max: '9999999', step: '0.01', inputmode: 'decimal', value: String(producto?.precio ?? ''), required: false },
      'Vacío: «A consultar».');
    const existencias = campo('Existencias', { type: 'number', min: '0', max: '999999', step: '1', inputmode: 'numeric', value: String(producto?.existencias ?? ''), required: false },
      'Vacío: sin llevar la cuenta.');
    const etiquetas = campo('Etiquetas, separadas por coma', { value: producto?.etiquetas.join(', ') ?? '', maxlength: '200', placeholder: 'Oferta, Hecho a mano', autocomplete: 'off', required: false });
    const categorias = selectorDeCategorias(catalogo, producto?.categorias ?? []);
    const variantes = editorDeVariantes(producto?.variantes ?? []);
    const condicion = (valor: string, texto: string) => h('label', { class: 'opcion' },
      h('input', { type: 'radio', name: 'condicion', value: valor, checked: (producto?.condicion ?? 'nuevo') === valor }), h('span', {}, texto));
    const condiciones = h('fieldset', {}, h('legend', {}, 'Condición'), h('div', { class: 'opciones' }, condicion('nuevo', 'Nuevo'), condicion('usado', 'Usado')));
    const visible = h('input', { type: 'checkbox', checked: producto?.visible ?? true });

    return formulario(producto ? 'Guardar cambios' : 'Crear producto', [
      nombre.caja, descripcion.caja, h('div', { class: 'par' }, precio.caja, existencias.caja), categorias.caja, variantes.caja,
      etiquetas.caja, condiciones, h('label', { class: 'interruptor' }, visible, 'Mostrar en el catálogo'),
    ], async () => {
      const datos: DatosProducto = {
        nombre: nombre.entrada.value.trim(),
        descripcion: descripcion.entrada.value.trim(),
        precio: leerNumero(precio.entrada),
        existencias: leerNumero(existencias.entrada),
        condicion: condiciones.querySelector<HTMLInputElement>('input:checked')!.value as DatosProducto['condicion'],
        visible: visible.checked,
        categorias: categorias.leer(),
        etiquetas: separarLista(etiquetas.entrada.value),
        variantes: variantes.leer(),
      };
      if (!datos.nombre) throw new Aviso('Escribe el nombre del producto.');
      if (datos.categorias.length > 10) throw new Aviso('Elige hasta 10 categorías.');
      if (datos.etiquetas.length > 10) throw new Aviso('Escribe hasta 10 etiquetas.');
      if (producto) await cambiarProducto(catalogo.uid, producto.id, datos);
      else await crearProducto(catalogo.uid, datos);
      cerrar();
      avisar(producto ? `Se guardaron los cambios de ${datos.nombre}.` : `${datos.nombre} ya está en tu lista.`);
    });
  }, 'ancha');
}

const agotado = (p: Producto) => p.existencias === 0;

export function seccionProductos(catalogo: Catalogo, enlace: string): Seccion {
  const { uid } = catalogo;
  const filtros = cifras<Producto>([
    { titulo: 'Todos', incluye: () => true },
    { titulo: 'Visibles', incluye: (p) => p.visible },
    { titulo: 'Ocultos', incluye: (p) => !p.visible },
    { titulo: 'Agotados', incluye: agotado },
  ], () => pintar());
  const lista = h('ul', { class: 'renglones' });
  const mensaje = h('p', { class: 'mensaje', role: 'status' }, 'Cargando productos…');
  const buscar = h('input', { type: 'search', placeholder: 'Busca por nombre o etiqueta', 'aria-label': 'Buscar producto', input: () => pintar() });
  const elegirCategoria = h('select', { 'aria-label': 'Filtrar por categoría', change: () => pintar() });

  function fila(p: Producto): HTMLElement {
    const accion = (dibujo: Icono, texto: string, hacer: () => void) =>
      h('button', { class: 'txt', type: 'button', 'aria-label': `${texto}: ${p.nombre}`, click: hacer }, icono(dibujo), texto);
    const nombres = p.categorias.flatMap((id) => catalogo.categorias?.find((c) => c.id === id)?.nombre ?? []);
    const detalle = [...nombres, ...p.variantes.map((v) => `${v.tipo}: ${v.valores.length}`)].join(' · ');
    return h('li', {},
      h('div', { class: 'quien' }, h('b', {}, p.nombre), h('small', {}, detalle || 'Sin categoría'),
        p.etiquetas.length > 0 && h('div', { class: 'etiquetas' }, ...p.etiquetas.map((e) => h('span', {}, e)))),
      h('div', { class: 'dato' }, h('b', {}, pesos(p.precio)),
        h('small', { class: agotado(p) ? 'agotado' : '' }, p.existencias === null ? 'Sin contar existencias' : agotado(p) ? 'Agotado' : `${p.existencias} en existencia`)),
      h('span', { class: p.visible ? 'estado si' : 'estado no' }, p.visible ? 'Visible' : 'Oculto'),
      h('div', { class: 'acciones' },
        accion('editar', 'Editar', () => ventanaProducto(catalogo, p)),
        p.visible
          ? accion('ocultar', 'Ocultar', () => intentar(() => cambiarProducto(uid, p.id, { visible: false }), `${p.nombre} ya no se muestra.`))
          : accion('ver', 'Mostrar', () => intentar(() => cambiarProducto(uid, p.id, { visible: true }), `${p.nombre} ya se muestra.`)),
        accion('copiar', 'Duplicar', () => intentar(() => duplicarProducto(uid, p), `Creamos una copia oculta de ${p.nombre}.`)),
        accion('borrar', 'Eliminar', () => confirmar(`¿Eliminar ${p.nombre}?`, 'Se borrará para siempre. Si solo quieres dejar de mostrarlo, ocúltalo.',
          'Eliminar', () => eliminarProducto(uid, p.id), `${p.nombre} se eliminó.`))));
  }

  function pintar(): void {
    const { productos, categorias } = catalogo;
    if (!productos || !categorias) return;
    const elegida = elegirCategoria.value;
    elegirCategoria.replaceChildren(h('option', { value: '' }, 'Todas las categorías'), ...categorias.map((c) => h('option', { value: c.id }, c.nombre)));
    elegirCategoria.value = categorias.some((c) => c.id === elegida) ? elegida : '';
    elegirCategoria.hidden = !categorias.length;

    const texto = sinAcentos(buscar.value.trim());
    const visibles = filtros.aplicar(productos).filter((p) =>
      (!elegirCategoria.value || p.categorias.includes(elegirCategoria.value))
      && [p.nombre, ...p.etiquetas].some((x) => sinAcentos(x).includes(texto)));
    lista.replaceChildren(...visibles.map(fila));
    mensaje.textContent = visibles.length ? ''
      : !productos.length ? 'Todavía no tienes productos. Agrega el primero.'
        : 'Ningún producto coincide con lo que elegiste.';
  }

  return {
    pintar,
    fallar: (texto) => { mensaje.textContent = texto; },
    caja: h('div', {},
      encabezado('Productos', 'Lo que marques como visible aparecerá en tu catálogo.',
        h('div', { class: 'enlaces' },
          h('a', { class: 'bt claro', href: `/${enlace}`, target: '_blank' }, icono('ver'), 'Ver mi catálogo'),
          h('button', { class: 'bt', type: 'button', click: () => ventanaProducto(catalogo) }, icono('mas'), 'Agregar producto'))),
      h('section', { class: 'vidrio lista' },
        h('div', { class: 'junto' }, h('div', { class: 'buscador' }, icono('buscar'), buscar), elegirCategoria), filtros.caja, lista, mensaje)),
  };
}
