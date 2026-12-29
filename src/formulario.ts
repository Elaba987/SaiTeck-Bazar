import { h } from './dom';
import { explicar } from './errores';

/** Formulario que se bloquea mientras guarda y muestra el error junto al botón. */
export function formulario(boton: string, campos: Node[], alEnviar: () => Promise<void>): HTMLFormElement {
  const error = h('p', { class: 'error', role: 'alert' });
  const enviar = h('button', { class: 'bt ancho', type: 'submit' }, boton);
  return h('form', {
    submit: async (evento: SubmitEvent) => {
      evento.preventDefault();
      if (enviar.disabled) return;
      error.textContent = '';
      enviar.disabled = true;
      try {
        await alEnviar();
      } catch (e) {
        error.textContent = explicar(e);
      } finally {
        enviar.disabled = false;
      }
    },
  }, ...campos, error, enviar);
}

export function abrirVentana(titulo: string, contenido: (cerrar: () => void) => Node): void {
  const ventana = h('dialog', { 'aria-label': titulo, close: () => ventana.remove() });
  const cerrar = () => ventana.close();
  ventana.append(
    h('button', { class: 'cerrar', type: 'button', 'aria-label': 'Cerrar', click: cerrar }, '×'),
    h('h2', {}, titulo),
    contenido(cerrar),
  );
  document.body.append(ventana);
  ventana.showModal();
}
