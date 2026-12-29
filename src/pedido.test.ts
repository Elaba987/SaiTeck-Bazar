import { expect, test } from 'vitest';
import type { Producto } from './catalogo';
import { agregar, disponibles, enlaceDeWhatsapp, mensajeDePedido, recuperar, totalizar } from './pedido';

const producto = (extra: Partial<Producto>): Producto => ({
  id: 'p', nombre: 'P', descripcion: '', precio: 100, existencias: null, condicion: 'nuevo', visible: true, categorias: [], etiquetas: [], variantes: [], ...extra,
});
const vestido = producto({ id: 'v', nombre: 'Vestido', precio: 350.5, existencias: 3, variantes: [{ tipo: 'Talla', valores: ['S', 'M'] }] });
const bolsa = producto({ id: 'b', nombre: 'Bolsa & más', precio: null });
const catalogo = [vestido, bolsa];

test('junta renglones iguales y respeta las existencias entre variantes', () => {
  let pedido = agregar([], vestido, ['S'], 1);
  pedido = agregar(pedido, vestido, ['S'], 1);
  expect(pedido).toEqual([{ id: 'v', opciones: ['S'], cantidad: 2 }]);
  pedido = agregar(pedido, vestido, ['M'], 5);
  expect(pedido.map((r) => r.cantidad)).toEqual([2, 1]);
  expect(disponibles(pedido, vestido)).toBe(0);
  expect(agregar(pedido, vestido, ['M'], 1)).toBe(pedido);
});

test('recupera solo lo que todavía se puede pedir', () => {
  expect(recuperar([
    { id: 'v', opciones: ['S'], cantidad: 9 }, { id: 'v', opciones: ['XL'], cantidad: 1 },
    { id: 'borrado', opciones: [], cantidad: 1 }, { id: 'b', opciones: [], cantidad: -2 }, { id: 'b', opciones: [], cantidad: 1.5 }, null,
  ], catalogo)).toEqual([{ id: 'v', opciones: ['S'], cantidad: 3 }]);
  expect(recuperar({ malo: 1 }, catalogo)).toEqual([]);
});

test('escribe el mensaje con total, variantes y nota', () => {
  const pedido = agregar(agregar([], vestido, ['M'], 2), bolsa, [], 1);
  expect(totalizar(pedido, catalogo)).toEqual({ piezas: 3, total: 701, faltanPrecios: true });
  const texto = mensajeDePedido('Hola', pedido, catalogo, ' Para el viernes ');
  expect(texto).toBe('Hola\n\n*Mi pedido*\n• 2 × Vestido (Talla: M): $701\n• 1 × Bolsa & más: precio a consultar\n\n*Total:* $701 + lo que está a consultar\n\nNota: Para el viernes');
  const enlace = new URL(enlaceDeWhatsapp('522311234567', texto));
  expect(enlace.pathname).toBe('/522311234567');
  expect(enlace.searchParams.get('text')).toBe(texto);
});
