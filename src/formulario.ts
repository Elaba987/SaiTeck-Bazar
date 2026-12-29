import { avisar, h } from './dom';
import { explicar } from './errores';

/** Formulario que se bloquea mientras guarda y muestra el error junto al botón. */
export function formulario(boton: string, campos: Node[], alEnviar: () => Promise<void>): HTMLFormElement {
  const error = h('p', { class: 'error', role: 'alert' });
  const enviar = h('button', { class: 'bt ancho', type: 'submit' }, boton);
  return h('form', {
    input: () => { error.textContent = ''; },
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

export function abrirVentana(titulo: string, contenido: (cerrar: () => void) => Node, clase = ''): void {
  const ventana = h('dialog', { class: clase, 'aria-label': titulo, close: () => ventana.remove() });
  const cerrar = () => ventana.close();
  ventana.append(
    h('button', { class: 'cerrar', type: 'button', 'aria-label': 'Cerrar', click: cerrar }, '×'),
    h('h2', {}, titulo),
    contenido(cerrar),
  );
  document.body.append(ventana);
  ventana.showModal();
}

/** Pregunta antes de una acción que quita algo de la vista o lo borra. */
export function confirmar(titulo: string, texto: string, boton: string, hacer: () => Promise<void>, exito: string): void {
  abrirVentana(titulo, (cerrar) => h('div', {}, h('p', {}, texto), formulario(boton, [], async () => {
    await hacer();
    cerrar();
    avisar(exito);
  })));
}

export async function intentar(tarea: () => Promise<void>, exito: string): Promise<void> {
  try {
    await tarea();
    avisar(exito);
  } catch (error) {
    avisar(explicar(error));
  }
}
