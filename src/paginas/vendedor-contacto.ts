import { guardarContacto, type Contacto, type Ubicacion } from '../catalogo';
import { area, avisar, campo, h, icono } from '../dom';
import { Aviso } from '../errores';
import { formulario } from '../formulario';
import { encabezado } from '../marco';
import { numeroDeWhatsapp, usuarioDeRed } from '../textos';
import type { Seccion } from './vendedor';

const MAX_UBICACIONES = 5;

function editorDeUbicaciones(iniciales: Ubicacion[]): { caja: HTMLElement; leer: () => Ubicacion[] } {
  const lista = h('div', { class: 'ubicaciones' });
  const agregar = h('button', { class: 'bt claro chico', type: 'button', click: () => { nueva(); revisar(); } }, icono('mas'), 'Agregar ubicación');
  const revisar = () => { agregar.hidden = lista.childElementCount >= MAX_UBICACIONES; };

  function nueva(u: Ubicacion = { nombre: '', direccion: '', mapa: '' }): void {
    const caja = h('div', { class: 'ubicacion' },
      campo('Nombre (opcional)', { value: u.nombre, maxlength: '60', placeholder: 'Sucursal Centro', required: false }).caja,
      campo('Dirección', { value: u.direccion, maxlength: '200', placeholder: 'Calle, número, colonia, ciudad', required: false }).caja,
      campo('Enlace de Google Maps (opcional)', { value: u.mapa, type: 'url', maxlength: '500', placeholder: 'https://maps.app.goo.gl/…', required: false }).caja,
      h('button', { class: 'txt', type: 'button', click: () => { caja.remove(); revisar(); } }, 'Quitar ubicación'));
    lista.append(caja);
  }
  iniciales.forEach(nueva);
  revisar();

  return {
    caja: h('div', {}, lista, agregar),
    leer: () => [...lista.children].flatMap((caja) => {
      const [nombre = '', direccion = '', mapa = ''] = [...caja.querySelectorAll('input')].map((x) => x.value.trim());
      if (!nombre && !direccion && !mapa) return [];
      if (!direccion) throw new Aviso('Escribe la dirección de cada ubicación, o quítala.');
      if (mapa && !mapa.startsWith('https://')) throw new Aviso('El enlace de Google Maps debe empezar con https://');
      return [{ nombre, direccion, mapa }];
    }),
  };
}

export function seccionContacto(uid: string, actual?: Contacto): Seccion {
  const opcional = (titulo: string, valor: string | undefined, atributos: Record<string, string>, ayuda?: string) =>
    campo(titulo, { value: valor ?? '', required: false, ...atributos }, ayuda);
  const whatsapp = opcional('WhatsApp', actual?.whatsapp && `+${actual.whatsapp}`, { type: 'tel', placeholder: '231 123 4567', maxlength: '25' },
    'Aquí llegarán los pedidos. Si no es de México, incluye el código del país.');
  const mensaje = area('Saludo para quien te escribe (opcional)', { maxlength: '300', placeholder: 'Hola, vi tu catálogo y quiero más información.' }, actual?.mensaje);
  const telefono = opcional('Teléfono', actual?.telefono, { type: 'tel', maxlength: '25' });
  const horario = opcional('Horario', actual?.horario, { maxlength: '120', placeholder: 'Lunes a sábado, 9 a 7' });
  const redes = { maxlength: '200', autocapitalize: 'none', spellcheck: 'false', placeholder: 'tunegocio' };
  const instagram = opcional('Instagram', actual?.instagram, redes);
  const facebook = opcional('Facebook', actual?.facebook, redes);
  const tiktok = opcional('TikTok', actual?.tiktok, redes);
  const ubicaciones = editorDeUbicaciones(actual?.ubicaciones ?? []);

  function leerRed(entrada: HTMLInputElement, red: string, forma: RegExp): string {
    const usuario = usuarioDeRed(entrada.value);
    if (!forma.test(usuario)) throw new Aviso(`Revisa tu ${red}: escribe solo el usuario o pega la dirección completa.`);
    return usuario;
  }

  const grupo = (titulo: string, ...campos: HTMLElement[]) => h('section', { class: 'vidrio grupo' }, h('h2', {}, titulo), ...campos);
  const forma = formulario('Guardar contacto', [
    grupo('Mensajes y llamadas', whatsapp.caja, mensaje.caja, telefono.caja, horario.caja),
    grupo('Redes sociales', h('p', {}, 'Escribe tu usuario o pega la dirección de tu página.'), instagram.caja, facebook.caja, tiktok.caja),
    grupo('Ubicaciones', ubicaciones.caja),
  ], async () => {
    const contacto: Contacto = {
      whatsapp: numeroDeWhatsapp(whatsapp.entrada.value),
      mensaje: mensaje.entrada.value.trim(),
      telefono: telefono.entrada.value.trim(),
      horario: horario.entrada.value.trim(),
      instagram: leerRed(instagram.entrada, 'Instagram', /^[\w.]{0,30}$/),
      facebook: leerRed(facebook.entrada, 'Facebook', /^[\w.?=/%-]{0,120}$/),
      tiktok: leerRed(tiktok.entrada, 'TikTok', /^[\w.]{0,30}$/),
      ubicaciones: ubicaciones.leer(),
    };
    if (contacto.whatsapp && !/^\d{11,15}$/.test(contacto.whatsapp)) throw new Aviso('Revisa tu WhatsApp: debe tener 10 dígitos, o más con código de país.');
    if (!/^[\d+() -]*$/.test(contacto.telefono)) throw new Aviso('Revisa tu teléfono: usa solo números, espacios y guiones.');
    await guardarContacto(uid, contacto);
    whatsapp.entrada.value = contacto.whatsapp && `+${contacto.whatsapp}`;
    instagram.entrada.value = contacto.instagram;
    facebook.entrada.value = contacto.facebook;
    tiktok.entrada.value = contacto.tiktok;
    avisar('Tus datos de contacto quedaron guardados.');
  });
  forma.classList.add('contacto');
  return { caja: h('div', {}, encabezado('Contacto', 'Así te encontrarán y te escribirán tus clientes.'), forma) };
}
