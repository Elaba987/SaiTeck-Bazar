import type { Producto } from './catalogo';
import { pesos } from './textos';

export interface Renglon {
  id: string;
  /** Un valor por cada variante del producto, en el mismo orden. */
  opciones: string[];
  cantidad: number;
}

const MAX_CANTIDAD = 999;
const MAX_RENGLONES = 50;
const mismo = (a: Renglon, id: string, opciones: string[]) =>
  a.id === id && a.opciones.length === opciones.length && a.opciones.every((x, i) => x === opciones[i]);

export const describir = (p: Producto, opciones: string[]): string =>
  p.variantes.map((v, i) => `${v.tipo}: ${opciones[i]}`).join(', ');

/** Cuántas piezas más caben. Las existencias se reparten entre todas las variantes del producto. */
export function disponibles(pedido: Renglon[], p: Producto): number {
  const pedidas = pedido.reduce((n, r) => (r.id === p.id ? n + r.cantidad : n), 0);
  return Math.max(0, Math.min(p.existencias ?? MAX_CANTIDAD, MAX_CANTIDAD) - pedidas);
}

/** Suma al pedido. Junta los renglones iguales y nunca pasa de lo disponible. */
export function agregar(pedido: Renglon[], p: Producto, opciones: string[], cantidad: number): Renglon[] {
  const suma = Math.min(cantidad, disponibles(pedido, p));
  if (suma <= 0) return pedido;
  if (pedido.some((r) => mismo(r, p.id, opciones))) {
    return pedido.map((r) => (mismo(r, p.id, opciones) ? { ...r, cantidad: r.cantidad + suma } : r));
  }
  return pedido.length < MAX_RENGLONES ? [...pedido, { id: p.id, opciones, cantidad: suma }] : pedido;
}

/** Recupera un pedido guardado en el navegador, sin lo que ya no existe o ya no alcanza. */
export function recuperar(guardado: unknown, productos: Producto[]): Renglon[] {
  if (!Array.isArray(guardado)) return [];
  return guardado.reduce<Renglon[]>((pedido, r: Partial<Renglon> | null) => {
    const p = productos.find((x) => x.id === r?.id);
    const opciones = r?.opciones;
    const sirve = p && Array.isArray(opciones) && opciones.length === p.variantes.length
      && p.variantes.every((v, i) => v.valores.includes(opciones[i]!))
      && Number.isInteger(r?.cantidad);
    return sirve ? agregar(pedido, p, opciones, r!.cantidad!) : pedido;
  }, []);
}

export function totalizar(pedido: Renglon[], productos: Producto[]): { piezas: number; total: number; faltanPrecios: boolean } {
  let centavos = 0;
  let piezas = 0;
  let faltanPrecios = false;
  for (const r of pedido) {
    const precio = productos.find((p) => p.id === r.id)!.precio;
    piezas += r.cantidad;
    if (precio === null) faltanPrecios = true;
    else centavos += Math.round(precio * 100) * r.cantidad;
  }
  return { piezas, total: centavos / 100, faltanPrecios };
}

/** "$480", "$480 + lo que está a consultar" o "A consultar". */
export function textoDelTotal({ total, faltanPrecios }: { total: number; faltanPrecios: boolean }): string {
  if (!faltanPrecios) return pesos(total);
  return total ? `${pesos(total)} + lo que está a consultar` : 'A consultar';
}

export function mensajeDePedido(saludo: string, pedido: Renglon[], productos: Producto[], nota: string): string {
  const renglones = pedido.map((r) => {
    const p = productos.find((x) => x.id === r.id)!;
    const detalle = describir(p, r.opciones);
    const precio = p.precio === null ? 'precio a consultar' : pesos(Math.round(p.precio * 100) * r.cantidad / 100);
    return `• ${r.cantidad} × ${p.nombre}${detalle && ` (${detalle})`}: ${precio}`;
  });
  return [saludo, '', '*Mi pedido*', ...renglones, '', `*Total:* ${textoDelTotal(totalizar(pedido, productos))}`,
    ...(nota.trim() ? ['', `Nota: ${nota.trim()}`] : [])].join('\n');
}

export const enlaceDeWhatsapp = (numero: string, texto: string): string => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
