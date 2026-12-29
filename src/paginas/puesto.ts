import { APARIENCIA, aplicarApariencia, atenderVistaPrevia } from '../apariencia';
import type { Contacto, Producto } from '../catalogo';
import { area, avisar, h, icono, type Icono } from '../dom';
import { Aviso } from '../errores';
import { abrirVentana, formulario } from '../formulario';
import { agregar, describir, disponibles, enlaceDeWhatsapp, mensajeDePedido, recuperar, textoDelTotal, totalizar, type Renglon } from '../pedido';
import type { Puesto } from '../publico';
import { pesos, sinAcentos } from '../textos';

const SALUDO = 'Hola, vi tu catálogo en el Bazar de SaikiTeck.';

function enlaceExterno(href: string, dibujo: Icono, texto: string, clase = 'bt claro chico'): HTMLElement {
  return h('a', { class: clase, href, target: '_blank', rel: 'noopener noreferrer' }, icono(dibujo), texto);
}

/** Botones de menos y más. `cambiar` recibe 1 o -1. */
function contador(cantidad: number, puedeSumar: boolean, nombre: string, cambiar: (paso: number) => void, puedeRestar = true): HTMLElement {
  return h('div', { class: 'contador', role: 'group', 'aria-label': `Cantidad de ${nombre}` },
    h('button', { type: 'button', 'aria-label': 'Quitar uno', disabled: !puedeRestar, click: () => cambiar(-1) }, icono('menos')),
    h('output', {}, String(cantidad)),
    h('button', { type: 'button', 'aria-label': 'Agregar uno', disabled: !puedeSumar, click: () => cambiar(1) }, icono('mas')));
}

/** Vuelve a dibujar sin que el teclado pierda el botón que estaba usando. */
function redibujar(caja: HTMLElement, hijos: Node[]): void {
  const botones = () => [...caja.querySelectorAll('button')];
  const i = botones().indexOf(document.activeElement as HTMLButtonElement);
  caja.replaceChildren(...hijos);
  if (i < 0) return;
  const lista = botones();
  const destino = lista[Math.min(i, lista.length - 1)];
  (destino?.disabled ? lista.find((b) => !b.disabled) : destino)?.focus();
}

function informacion(c: Contacto): HTMLElement | null {
  const redes = [
    c.instagram && enlaceExterno(`https://www.instagram.com/${c.instagram}`, 'instagram', 'Instagram'),
    c.facebook && enlaceExterno(`https://www.facebook.com/${c.facebook}`, 'facebook', 'Facebook'),
    c.tiktok && enlaceExterno(`https://www.tiktok.com/@${c.tiktok}`, 'tiktok', 'TikTok'),
  ].filter((x) => x !== '');
  const lugares = c.ubicaciones.map((u) => h('li', {},
    h('div', {}, u.nombre && h('b', {}, u.nombre), h('p', {}, u.direccion)),
    enlaceExterno(u.mapa || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(u.direccion)}`, 'ubicacion', 'Cómo llegar')));
  if (!redes.length && !lugares.length) return null;
  return h('section', { class: 'vidrio grupo visitanos' },
    lugares.length > 0 && h('div', {}, h('h2', {}, 'Dónde estamos'), h('ul', { class: 'lugares' }, ...lugares)),
    redes.length > 0 && h('div', {}, h('h2', {}, 'Síguenos'), h('div', { class: 'enlaces' }, ...redes)));
}

export function paginaPuesto(puesto: Puesto): HTMLElement {
  const { productos, contacto } = puesto;
  const whatsapp = contacto?.whatsapp ?? '';
  const saludo = contacto?.mensaje || SALUDO;
  const clave = `pedido-${puesto.uid}`;
  const porId = (id: string) => productos.find((p) => p.id === id)!;
  document.title = `${puesto.nombre} · Bazar de SaikiTeck`;

  const presentacion = h('p', { class: 'presentacion' });
  const vestir = (apariencia = APARIENCIA) => {
    aplicarApariencia(apariencia);
    presentacion.textContent = apariencia.descripcion;
    presentacion.hidden = !apariencia.descripcion;
  };
  vestir(puesto.apariencia);
  atenderVistaPrevia(vestir);

  // El navegador puede negar el almacenamiento: el pedido funciona igual, solo que no se recuerda.
  let pedido: Renglon[] = [];
  let nota = '';
  try { pedido = recuperar(JSON.parse(localStorage.getItem(clave) ?? '[]'), productos); } catch { /* sin pedido guardado */ }

  const insignia = h('strong', {});
  const botonPedido = h('button', { class: 'bt linea ver-pedido', type: 'button', hidden: !whatsapp, click: () => ventanaPedido() }, icono('bolsa'), 'Mi pedido', insignia);
  const resumen = h('span', {});
  const barra = h('button', { class: 'bt barra-pedido', type: 'button', click: () => ventanaPedido() }, icono('bolsa'), resumen);

  function cambiarPedido(nuevo: Renglon[]): void {
    pedido = nuevo;
    try { localStorage.setItem(clave, JSON.stringify(pedido)); } catch { /* no se recuerda */ }
    pintarResumen();
    pintar();
  }

  function pintarResumen(): void {
    const suma = totalizar(pedido, productos);
    insignia.textContent = String(suma.piezas);
    resumen.textContent = `Ver mi pedido (${suma.piezas}) · ${suma.total ? pesos(suma.total) : 'A consultar'}${suma.total && suma.faltanPrecios ? ' +' : ''}`;
    barra.hidden = !whatsapp || !suma.piezas;
  }

  function ventanaPedido(): void {
    abrirVentana('Mi pedido', (cerrar) => {
      const contenido = h('div', { class: 'pedido' });
      const campoNota = area('Nota para el negocio (opcional)', {
        maxlength: '500', placeholder: 'Entrega, dudas o detalles', input: () => { nota = campoNota.entrada.value; actualizar(); },
      }, nota);
      const enviar = enlaceExterno('', 'whatsapp', 'Enviar por WhatsApp', 'bt whatsapp ancho');
      const actualizar = () => enviar.setAttribute('href', enlaceDeWhatsapp(whatsapp, mensajeDePedido(saludo, pedido, productos, nota)));
      const pie = h('div', { class: 'pie' }, campoNota.caja, enviar,
        h('small', {}, `Se abrirá WhatsApp con tu pedido escrito. ${puesto.nombre} te confirmará existencias, pago y entrega.`),
        h('button', { class: 'txt', type: 'button', click: () => { cambiarPedido([]); nota = ''; cerrar(); avisar('Tu pedido quedó vacío.'); } }, 'Vaciar pedido'));

      const cambiar = (r: Renglon, paso: number) => {
        cambiarPedido(paso > 0
          ? agregar(pedido, porId(r.id), r.opciones, 1)
          : pedido.map((x) => (x === r ? { ...x, cantidad: x.cantidad - 1 } : x)).filter((x) => x.cantidad > 0));
        dibujar();
      };
      function dibujar(): void {
        pie.hidden = !pedido.length;
        if (!pedido.length) return redibujar(contenido, [h('p', { class: 'mensaje' }, 'Todavía no agregas productos.')]);
        redibujar(contenido, [
          h('ul', {}, ...pedido.map((r) => {
            const p = porId(r.id);
            return h('li', {},
              h('div', {}, h('b', {}, p.nombre), h('small', {}, describir(p, r.opciones)),
                h('span', {}, p.precio === null ? 'A consultar' : pesos(Math.round(p.precio * 100) * r.cantidad / 100))),
              contador(r.cantidad, disponibles(pedido, p) > 0, p.nombre, (paso) => cambiar(r, paso)));
          })),
          h('p', { class: 'total' }, h('span', {}, 'Total'), h('b', {}, textoDelTotal(totalizar(pedido, productos)))),
        ]);
        actualizar();
      }
      dibujar();
      return h('div', {}, contenido, pie);
    });
  }

  function sumar(p: Producto, opciones: string[], cantidad: number): void {
    const nuevo = agregar(pedido, p, opciones, cantidad);
    if (nuevo === pedido) throw new Aviso(disponibles(pedido, p) ? 'Tu pedido ya está lleno. Envíalo y empieza otro.' : 'Ya tienes en tu pedido todo lo disponible.');
    cambiarPedido(nuevo);
    avisar(`${p.nombre} está en tu pedido.`);
  }

  function ventanaProducto(p: Producto): void {
    abrirVentana(p.nombre, (cerrar) => {
      const grupos = p.variantes.map((v, i) => h('fieldset', {}, h('legend', {}, v.tipo),
        h('div', { class: 'opciones' }, ...v.valores.map((valor) => h('label', { class: 'opcion' },
          h('input', { type: 'radio', name: `variante-${i}`, value: valor, checked: v.valores.length === 1 }), h('span', {}, valor))))));
      const libres = disponibles(pedido, p);
      let cantidad = 1;
      const cuantos = h('div', {});
      const dibujar = () => redibujar(cuantos, [contador(cantidad, cantidad < libres, p.nombre, (paso) => { cantidad += paso; dibujar(); }, cantidad > 1)]);
      dibujar();

      const detalles = [
        h('p', { class: 'precio' }, pesos(p.precio)),
        p.descripcion ? h('p', { class: 'descripcion' }, p.descripcion) : null,
        h('div', { class: 'etiquetas' }, ...datos(p)),
      ].filter((x) => x !== null);
      if (!whatsapp || !libres) {
        const motivo = !whatsapp ? 'Este negocio todavía no recibe pedidos por WhatsApp.'
          : p.existencias === 0 ? 'Está agotado por ahora.' : 'Ya tienes en tu pedido todo lo disponible.';
        return h('div', { class: 'detalle' }, ...detalles, ...(p.variantes.map((v) => h('p', {}, h('b', {}, `${v.tipo}: `), v.valores.join(', ')))),
          h('p', { class: 'nota' }, motivo));
      }
      return h('div', { class: 'detalle' }, ...detalles, formulario('Agregar a mi pedido', [...grupos, cuantos], async () => {
        const opciones = grupos.map((g, i) => {
          const elegida = g.querySelector<HTMLInputElement>('input:checked');
          if (!elegida) throw new Aviso(`Elige una opción de ${p.variantes[i]!.tipo.toLowerCase()}.`);
          return elegida.value;
        });
        sumar(p, opciones, cantidad);
        cerrar();
      }));
    });
  }

  function datos(p: Producto): HTMLElement[] {
    return [...(p.condicion === 'usado' ? ['Usado'] : []), ...p.etiquetas].map((e) => h('span', {}, e));
  }

  function tarjeta(p: Producto): HTMLElement {
    const agotado = p.existencias === 0;
    const categoria = puesto.categorias.find((c) => p.categorias.includes(c.id));
    const directo = () => { try { sumar(p, [], 1); } catch (error) { avisar((error as Error).message); } };
    return h('li', { class: agotado ? 'agotado' : '' },
      h('div', { class: 'muestra' }, icono(categoria?.icono ?? 'productos'), agotado && h('span', {}, 'Agotado')),
      h('div', { class: 'texto' },
        h('button', { class: 'abrir', type: 'button', click: () => ventanaProducto(p) }, p.nombre),
        h('div', { class: 'etiquetas' }, ...datos(p))),
      h('div', { class: 'compra' }, h('b', {}, pesos(p.precio)),
        whatsapp !== '' && !agotado && h('button', {
          class: 'bt chico', type: 'button', 'aria-label': `${p.variantes.length ? 'Elegir opciones' : 'Agregar'}: ${p.nombre}`,
          click: () => (p.variantes.length ? ventanaProducto(p) : directo()),
        }, p.variantes.length ? 'Elegir' : 'Agregar')));
  }

  const usadas = puesto.categorias.filter((c) => productos.some((p) => p.categorias.includes(c.id)));
  let elegida = '';
  const lista = h('ul', { class: 'productos' });
  const mensaje = h('p', { class: 'mensaje', role: 'status' });
  const buscar = h('input', { type: 'search', placeholder: 'Busca un producto', 'aria-label': 'Buscar producto', input: () => pintar() });
  const filtros = [{ id: '', nombre: 'Todo' }, ...usadas].map((c) => h('button', {
    type: 'button', 'aria-pressed': String(!c.id),
    click: (e: MouseEvent) => {
      elegida = c.id;
      filtros.forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      pintar();
    },
  }, c.nombre));

  let mostrados = '';
  function pintar(): void {
    const texto = sinAcentos(buscar.value.trim());
    const visibles = productos.filter((p) => (!elegida || p.categorias.includes(elegida))
      && [p.nombre, p.descripcion, ...p.etiquetas].some((x) => sinAcentos(x).includes(texto)));
    const ids = visibles.map((p) => p.id).join();
    if (ids !== mostrados || !lista.childElementCount) lista.replaceChildren(...visibles.map(tarjeta));
    mostrados = ids;
    mensaje.textContent = visibles.length ? ''
      : productos.length ? 'Ningún producto coincide con tu búsqueda.' : 'Este negocio está acomodando sus productos. Vuelve pronto.';
  }
  pintar();
  pintarResumen();

  return h('div', { class: 'panel puesto' },
    h('header', {}, h('a', { class: 'marca', href: `/${puesto.enlace}` }, puesto.nombre), botonPedido),
    h('main', {},
      h('div', { class: 'saludo' },
        h('div', {}, h('h1', {}, puesto.nombre), h('p', {}, puesto.giro), presentacion,
          contacto?.horario ? h('p', { class: 'horario' }, icono('reloj'), contacto.horario) : null),
        h('div', { class: 'enlaces' },
          whatsapp !== '' && enlaceExterno(enlaceDeWhatsapp(whatsapp, saludo), 'whatsapp', 'Escribir', 'bt whatsapp'),
          !!contacto?.telefono && h('a', { class: 'bt claro', href: `tel:${contacto.telefono.replace(/[^\d+]/g, '')}` }, icono('contacto'), 'Llamar'))),
      productos.length > 0 && h('div', { class: 'explorar' },
        h('div', { class: 'buscador' }, icono('buscar'), buscar),
        usadas.length > 0 && h('div', { class: 'filtros', role: 'group', 'aria-label': 'Categorías' }, ...filtros)),
      lista, mensaje,
      contacto ? informacion(contacto) : null,
      h('footer', {}, 'Un puesto del ', h('a', { href: '/' }, 'Bazar de SaikiTeck'))),
    barra);
}
