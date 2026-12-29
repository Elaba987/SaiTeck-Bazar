import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { avisar, campo, h, icono, marca, type Icono } from '../dom';
import { aEnlace, LARGO_ENLACE, problemaDeEnlace } from '../enlace';
import { Aviso, explicar } from '../errores';
import { abrirVentana, formulario } from '../formulario';
import { cambiarEnlace, cambiarEstado, darDeAlta, enviarCorreoDeContrasena, escucharVendedores, type Vendedor } from '../vendedores';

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
  abrirVentana(`¿Suspender ${v.nombre}?`, (cerrar) => h('div', {},
    h('p', {}, 'Su catálogo dejará de mostrarse. No se borra nada y puedes reactivarlo cuando quieras.'),
    formulario('Suspender', [], async () => {
      await cambiarEstado(v.uid, false);
      cerrar();
      avisar(`${v.nombre} quedó suspendido.`);
    })));
}

async function intentar(tarea: () => Promise<void>, exito: string): Promise<void> {
  try {
    await tarea();
    avisar(exito);
  } catch (error) {
    avisar(explicar(error));
  }
}

const FECHA = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });

function fila(v: Vendedor): HTMLElement {
  const accion = (dibujo: Icono, texto: string, hacer: () => void) =>
    h('button', { class: 'bt claro chico', type: 'button', 'aria-label': `${texto}: ${v.nombre}`, click: hacer }, icono(dibujo), texto);
  const sobreEnlace = (dibujo: Icono, texto: string, hacer: () => void) =>
    h('button', { class: 'redondo', type: 'button', title: texto, 'aria-label': `${texto}: ${v.nombre}`, click: hacer }, icono(dibujo));
  return h('tr', {},
    h('td', {}, h('div', { class: 'negocio' },
      h('span', { class: 'inicial', 'aria-hidden': 'true' }, [...v.nombre][0]!.toUpperCase()),
      h('div', {}, h('b', {}, v.nombre), h('small', {}, v.giro), h('small', {}, v.correo)))),
    h('td', {}, h('div', { class: 'enlace' }, h('span', {}, `/${v.enlace}`),
      sobreEnlace('copiar', 'Copiar enlace', () => intentar(() => navigator.clipboard.writeText(`${location.origin}/${v.enlace}`), 'Enlace copiado.')),
      sobreEnlace('editar', 'Cambiar enlace', () => ventanaEnlace(v)))),
    h('td', { class: 'fecha' }, v.creado ? FECHA.format(v.creado.toDate()) : ''),
    h('td', {}, h('span', { class: v.activo ? 'estado si' : 'estado no' }, v.activo ? 'Activo' : 'Suspendido')),
    h('td', {}, h('div', { class: 'acciones' },
      accion('correo', 'Reenviar correo', () => intentar(() => enviarCorreoDeContrasena(v.correo), `Correo enviado a ${v.correo}.`)),
      v.activo
        ? accion('pausa', 'Suspender', () => ventanaSuspender(v))
        : accion('reanudar', 'Reactivar', () => intentar(() => cambiarEstado(v.uid, true), `${v.nombre} está activo otra vez.`)))));
}

const FILTROS = {
  todos: { titulo: 'Vendedores', incluye: () => true },
  activos: { titulo: 'Activos', incluye: (v: Vendedor) => v.activo },
  suspendidos: { titulo: 'Suspendidos', incluye: (v: Vendedor) => !v.activo },
};
type Filtro = keyof typeof FILTROS;

export function paginaAdmin(correo: string): { pagina: HTMLElement; alSalir: () => void } {
  let vendedores: Vendedor[] | undefined;
  let filtro: Filtro = 'todos';

  const cifras = (Object.keys(FILTROS) as Filtro[]).map((clave) => {
    const numero = h('strong', {}, '–');
    const boton = h('button', { class: `cifra ${clave}`, type: 'button', click: () => { filtro = clave; pintar(); } },
      h('span', {}, FILTROS[clave].titulo), numero);
    return { clave, numero, boton };
  });
  const filas = h('tbody');
  const tabla = h('table', { hidden: true },
    h('thead', {}, h('tr', {}, ...['Negocio', 'Enlace', 'Alta', 'Estado', 'Acciones'].map((t) => h('th', { scope: 'col' }, t)))), filas);
  const mensaje = h('p', { class: 'mensaje', role: 'status' }, 'Cargando vendedores…');
  const buscar = h('input', { type: 'search', placeholder: 'Busca por nombre, giro o correo', 'aria-label': 'Buscar vendedor', input: () => pintar() });

  function pintar(): void {
    for (const { clave, numero, boton } of cifras) {
      boton.setAttribute('aria-pressed', String(clave === filtro));
      if (vendedores) numero.textContent = String(vendedores.filter(FILTROS[clave].incluye).length);
    }
    if (!vendedores) return;
    const texto = buscar.value.trim().toLowerCase();
    const visibles = vendedores.filter((v) => FILTROS[filtro].incluye(v)
      && (aEnlace(`${v.nombre} ${v.giro}`).includes(aEnlace(texto)) || v.correo.toLowerCase().includes(texto)));
    filas.replaceChildren(...visibles.map(fila));
    tabla.hidden = !visibles.length;
    mensaje.textContent = visibles.length ? ''
      : !vendedores.length ? 'Todavía no hay vendedores. Da de alta al primero.'
        : texto ? 'Ningún vendedor coincide con tu búsqueda.'
          : `No hay vendedores ${filtro}.`;
  }
  pintar();

  const alSalir = escucharVendedores(
    (v) => { vendedores = v; pintar(); },
    (error) => { mensaje.textContent = explicar(error); },
  );

  const pagina = h('div', { class: 'panel' },
    h('aside', {}, marca(),
      h('nav', { 'aria-label': 'Panel' },
        h('a', { href: '/admin', 'aria-current': 'page' }, icono('vendedores'), 'Vendedores'),
        h('a', { href: '/' }, icono('tienda'), 'Ver el bazar')),
      h('div', { class: 'cuenta' }, h('small', {}, 'Administrador'), h('span', {}, correo),
        h('button', { type: 'button', click: () => signOut(auth) }, icono('salir'), 'Cerrar sesión'))),
    h('main', {},
      h('div', { class: 'titulo' },
        h('div', {}, h('h1', {}, 'Vendedores'), h('p', {}, 'Da de alta negocios y decide cuáles se muestran en el bazar.')),
        h('button', { class: 'bt ambar', type: 'button', click: ventanaAlta }, icono('mas'), 'Dar de alta')),
      h('div', { class: 'cifras' }, ...cifras.map((c) => c.boton)),
      h('section', { class: 'vidrio lista' },
        h('div', { class: 'buscador' }, icono('buscar'), buscar), tabla, mensaje)));
  return { pagina, alSalir };
}
