import { avisar, campo, h, icono, type Icono } from '../dom';
import { aEnlace, LARGO_ENLACE, problemaDeEnlace } from '../enlace';
import { Aviso, explicar } from '../errores';
import { abrirVentana, confirmar, formulario, intentar } from '../formulario';
import { cifras, encabezado, marco } from '../marco';
import { cambiarEnlace, cambiarEstado, darDeAlta, enviarCorreoDeContrasena, escucharVendedores, type Vendedor } from '../vendedores';
import { sinAcentos } from '../textos';

const GIROS = ['Accesorios', 'Artesanías', 'Belleza', 'Comida', 'Hogar', 'Panadería', 'Plantas', 'Ropa', 'Servicios'];
const direccion = (enlace: string) => `${location.host}/${enlace}`;

function revisarEnlace(enlace: string): string {
  const problema = problemaDeEnlace(enlace);
  if (problema) throw new Aviso(problema);
  return enlace;
}

function ventanaAlta(): void {
  abrirVentana('Dar de alta a un vendedor', (cerrar) => {
    const nombre = campo('Nombre del negocio', { maxlength: '60', autocomplete: 'off' });
    const giro = campo('Giro', { maxlength: '40', list: 'giros', autocomplete: 'off' });
    const correo = campo('Correo del vendedor', { type: 'email', maxlength: '254', autocomplete: 'off' },
      'Ahí recibirá un mensaje para elegir su contraseña.');
    const enlace = campo('Enlace', { maxlength: String(LARGO_ENLACE), autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' });
    const vista = h('small', {}, direccion('…'));
    enlace.caja.append(vista);

    let enlacePropio = false;
    const pintar = () => { vista.textContent = direccion(enlace.entrada.value || '…'); };
    nombre.entrada.addEventListener('input', () => {
      if (!enlacePropio) enlace.entrada.value = aEnlace(nombre.entrada.value);
      pintar();
    });
    enlace.entrada.addEventListener('input', () => {
      enlacePropio = enlace.entrada.value !== '';
      pintar();
    });

    return formulario('Dar de alta', [
      nombre.caja, giro.caja, h('datalist', { id: 'giros' }, ...GIROS.map((g) => h('option', { value: g }))), enlace.caja, correo.caja,
    ], async () => {
      const alta = {
        nombre: nombre.entrada.value.trim(),
        giro: giro.entrada.value.trim(),
        correo: correo.entrada.value.trim(),
        enlace: revisarEnlace(enlace.entrada.value.trim()),
      };
      if (!alta.nombre || !alta.giro) throw new Aviso('Escribe el nombre y el giro del negocio.');
      await darDeAlta(alta);
      cerrar();
      try {
        await enviarCorreoDeContrasena(alta.correo);
        avisar(`${alta.nombre} ya está dado de alta. Le enviamos un correo a ${alta.correo}.`);
      } catch {
        avisar(`${alta.nombre} ya está dado de alta, pero el correo no salió. Usa «Reenviar correo».`);
      }
    });
  });
}

function ventanaEnlace(v: Vendedor): void {
  abrirVentana(`Enlace de ${v.nombre}`, (cerrar) => {
    const enlace = campo('Enlace', { value: v.enlace, maxlength: String(LARGO_ENLACE), autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' },
      `El anterior, ${direccion(v.enlace)}, seguirá llevando a este negocio.`);
    return formulario('Guardar enlace', [enlace.caja], async () => {
      await cambiarEnlace(v.uid, revisarEnlace(enlace.entrada.value.trim()));
      cerrar();
      avisar(`El enlace de ${v.nombre} quedó guardado.`);
    });
  });
}

function ventanaSuspender(v: Vendedor): void {
  confirmar(`¿Suspender ${v.nombre}?`, 'Su catálogo dejará de mostrarse. No se borra nada y puedes reactivarlo cuando quieras.',
    'Suspender', () => cambiarEstado(v.uid, false), `${v.nombre} quedó suspendido.`);
}

const FECHA = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });

function fila(v: Vendedor): HTMLElement {
  const accion = (dibujo: Icono, texto: string, hacer: () => void) =>
    h('button', { class: 'txt', type: 'button', 'aria-label': `${texto}: ${v.nombre}`, click: hacer }, icono(dibujo), texto);
  return h('li', {},
    h('div', { class: 'quien' }, h('b', {}, v.nombre), h('small', {}, `${v.giro} · ${v.correo}`)),
    h('div', { class: 'dato' }, `/${v.enlace}`, h('small', {}, v.creado ? `Desde el ${FECHA.format(v.creado.toDate())}` : '')),
    h('span', { class: v.activo ? 'estado si' : 'estado no' }, v.activo ? 'Activo' : 'Suspendido'),
    h('div', { class: 'acciones' },
      accion('copiar', 'Copiar enlace', () => intentar(() => navigator.clipboard.writeText(`${location.origin}/${v.enlace}`), 'Enlace copiado.')),
      accion('editar', 'Cambiar enlace', () => ventanaEnlace(v)),
      accion('correo', 'Reenviar correo', () => intentar(() => enviarCorreoDeContrasena(v.correo), `Correo enviado a ${v.correo}.`)),
      v.activo
        ? accion('pausa', 'Suspender', () => ventanaSuspender(v))
        : accion('reanudar', 'Reactivar', () => intentar(() => cambiarEstado(v.uid, true), `${v.nombre} está activo otra vez.`))));
}

export function paginaAdmin(correo: string): { pagina: HTMLElement; alSalir: () => void } {
  let vendedores: Vendedor[] | undefined;
  const filtros = cifras<Vendedor>([
    { titulo: 'Todos', incluye: () => true },
    { titulo: 'Activos', incluye: (v) => v.activo },
    { titulo: 'Suspendidos', incluye: (v) => !v.activo },
  ], () => pintar());
  const lista = h('ul', { class: 'renglones' });
  const mensaje = h('p', { class: 'mensaje', role: 'status' }, 'Cargando vendedores…');
  const buscar = h('input', { type: 'search', placeholder: 'Busca por nombre, giro o correo', 'aria-label': 'Buscar vendedor', input: () => pintar() });

  function pintar(): void {
    if (!vendedores) return;
    const texto = sinAcentos(buscar.value.trim());
    const visibles = filtros.aplicar(vendedores).filter((v) =>
      sinAcentos(`${v.nombre} ${v.giro} ${v.correo}`).includes(texto));
    lista.replaceChildren(...visibles.map(fila));
    mensaje.textContent = visibles.length ? ''
      : !vendedores.length ? 'Todavía no hay vendedores. Da de alta al primero.'
        : texto ? 'Ningún vendedor coincide con tu búsqueda.'
          : 'No hay vendedores en este grupo.';
  }

  const alSalir = escucharVendedores(
    (v) => { vendedores = v; pintar(); },
    (error) => { mensaje.textContent = explicar(error); },
  );

  const contenido = h('main', {},
    encabezado('Vendedores', 'Da de alta negocios y decide cuáles se muestran en el bazar.',
      h('button', { class: 'bt', type: 'button', click: ventanaAlta }, icono('mas'), 'Dar de alta')),
    h('section', { class: 'vidrio lista' },
      h('div', { class: 'buscador' }, icono('buscar'), buscar), filtros.caja, lista, mensaje));
  return {
    pagina: marco('Administrador', correo, [], contenido),
    alSalir,
  };
}
