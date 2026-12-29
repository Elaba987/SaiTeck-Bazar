import '@fontsource/pacifico';
import '@fontsource/shrikhand';
import '@fontsource-variable/fredoka';
import '@fontsource-variable/outfit';
import '@fontsource-variable/playfair-display';
import './estilos.css';
import { h, tarjetaCentral } from './dom';
import { problemaDeEnlace } from './enlace';

const app = document.getElementById('app')!;
const ruta = location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();

// Cada parte se descarga solo cuando hace falta: quien compra no carga el panel.
async function abrir(): Promise<void> {
  if (/^admin(\/|$)/.test(ruta)) {
    (await import('./panel')).abrirPanel(app);
  } else if (!ruta) {
    app.replaceChildren(tarjetaCentral(h('h1', {}, 'Estamos montando los puestos'),
      h('p', {}, 'Muy pronto podrás recorrer aquí los negocios del bazar.'),
      h('a', { class: 'bt ancho', href: '/admin' }, 'Soy vendedor')));
  } else {
    const puesto = problemaDeEnlace(ruta) ? null : await (await import('./publico')).abrirPuesto(ruta);
    if (puesto) {
      app.replaceChildren((await import('./paginas/puesto')).paginaPuesto(puesto));
      // Un enlace anterior sigue sirviendo, pero se comparte el actual.
      if (ruta !== puesto.enlace) history.replaceState(null, '', `/${puesto.enlace}`);
    } else {
      app.replaceChildren(tarjetaCentral(h('h1', {}, 'Este puesto no está abierto'),
        h('p', {}, 'Revisa que el enlace esté bien escrito, o pregunta al negocio si cambió.'),
        h('a', { class: 'bt ancho', href: '/' }, 'Ir al bazar')));
    }
  }
}

app.replaceChildren(h('p', { class: 'cargando', role: 'status' }, 'Abriendo…'));
abrir().catch((error: unknown) => {
  console.error(error);
  app.replaceChildren(tarjetaCentral(h('h1', {}, 'No pudimos abrir esta página'),
    h('p', { role: 'alert' }, 'Revisa tu internet e intenta de nuevo.'),
    h('button', { class: 'bt ancho', type: 'button', click: () => location.reload() }, 'Intentar de nuevo')));
});
