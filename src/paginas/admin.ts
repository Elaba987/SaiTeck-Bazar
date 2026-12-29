import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { avisar, campo, h, marca } from '../dom';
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

function fila(v: Vendedor): HTMLElement {
  const accion = (texto: string, hacer: () => void) =>
    h('button', { class: 'txt', type: 'button', 'aria-label': `${texto}: ${v.nombre}`, click: hacer }, texto);
  return h('li', { class: v.activo ? '' : 'pausa' },
    h('div', { class: 'quien' }, h('b', {}, v.nombre), h('small', {}, `${v.giro} · ${v.correo}`)),
    h('span', { class: 'enlace' }, `/${v.enlace}`),
    h('span', { class: v.activo ? 'estado si' : 'estado no' }, v.activo ? 'Activo' : 'Suspendido'),
    h('div', { class: 'acciones' },
      accion('Copiar enlace', () => intentar(() => navigator.clipboard.writeText(`${location.origin}/${v.enlace}`), 'Enlace copiado.')),
      accion('Cambiar enlace', () => ventanaEnlace(v)),
      accion('Reenviar correo', () => intentar(() => enviarCorreoDeContrasena(v.correo), `Correo enviado a ${v.correo}.`)),
      v.activo
        ? accion('Suspender', () => ventanaSuspender(v))
        : accion('Reactivar', () => intentar(() => cambiarEstado(v.uid, true), `${v.nombre} está activo otra vez.`))));
}

export function paginaAdmin(): { pagina: HTMLElement; alSalir: () => void } {
  let vendedores: Vendedor[] | undefined;
  const resumen = h('p', {}, 'Cargando vendedores…');
  const lista = h('ul', { class: 'vendedores' });
  const buscar = h('input', { type: 'search', placeholder: 'Busca por nombre, giro o correo', 'aria-label': 'Buscar vendedor', input: () => pintar() });

  function pintar(): void {
    if (!vendedores) return;
    const activos = vendedores.filter((v) => v.activo).length;
    resumen.textContent = vendedores.length
      ? `${activos} ${activos === 1 ? 'activo' : 'activos'}, ${vendedores.length - activos} ${vendedores.length - activos === 1 ? 'suspendido' : 'suspendidos'}.`
      : 'Todavía no hay vendedores.';
    buscar.hidden = vendedores.length === 0;
    const q = aEnlace(buscar.value);
    const visibles = vendedores.filter((v) => aEnlace(`${v.nombre} ${v.giro}`).includes(q) || v.correo.toLowerCase().includes(buscar.value.trim().toLowerCase()));
    lista.replaceChildren(...visibles.map(fila));
    if (vendedores.length && !visibles.length) lista.append(h('li', { class: 'vacio' }, 'Ningún vendedor coincide con tu búsqueda.'));
  }

  const alSalir = escucharVendedores(
    (v) => { vendedores = v; pintar(); },
    (error) => { resumen.textContent = explicar(error); },
  );

  const pagina = h('div', { class: 'panel' },
    h('header', {}, marca(), h('button', { class: 'bt linea', type: 'button', click: () => signOut(auth) }, 'Cerrar sesión')),
    h('main', {},
      h('div', { class: 'saludo' }, h('div', {}, h('h1', {}, 'Vendedores'), resumen),
        h('button', { class: 'bt', type: 'button', click: ventanaAlta }, 'Dar de alta')),
      buscar, lista));
  return { pagina, alSalir };
}
