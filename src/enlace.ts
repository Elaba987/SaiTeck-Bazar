export const LARGO_ENLACE = 40;

// La misma lista está en firestore.rules.
const RESERVADOS = ['admin', 'api', 'assets', 'bazar', 'index'];

/** "Panadería Doña Lupita" se vuelve "panaderia-dona-lupita". */
export function aEnlace(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, LARGO_ENLACE)
    .replace(/^-+|-+$/g, '');
}

/** Explica por qué no sirve un enlace, o devuelve null si es válido. */
export function problemaDeEnlace(enlace: string): string | null {
  if (!enlace) return 'Escribe un enlace.';
  if (enlace.length > LARGO_ENLACE) return `Usa ${LARGO_ENLACE} caracteres o menos.`;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(enlace)) return 'Usa solo minúsculas sin acento, números y guiones.';
  if (RESERVADOS.includes(enlace)) return 'Ese enlace lo usa el bazar. Elige otro.';
  return null;
}
