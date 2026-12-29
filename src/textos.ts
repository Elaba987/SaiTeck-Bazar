/** Para buscar sin que importen acentos ni mayúsculas. */
export const sinAcentos = (texto: string): string => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** "S, M , m" se vuelve ["S", "M"]: sin huecos ni repetidos. */
export function separarLista(texto: string): string[] {
  const vistos = new Set<string>();
  return texto.split(',').map((x) => x.trim()).filter((x) => {
    const clave = x.toLowerCase();
    if (!x || vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  });
}

/** Acepta el usuario, con o sin @, o la dirección completa que se copia de la red. */
export function usuarioDeRed(texto: string): string {
  const limpio = texto.trim();
  const direccion = limpio.match(/^(?:https?:\/\/)?(?:[a-z-]+\.)*(?:instagram|facebook|fb|tiktok)\.com\/(.+)$/i);
  if (!direccion) return limpio.replace(/^@/, '');
  const ruta = direccion[1]!.replace(/^@/, '');
  const id = ruta.match(/^profile\.php\?(?:.*&)?id=(\d+)/);
  return id ? `profile.php?id=${id[1]}` : ruta.replace(/[?#].*$/, '').replace(/\/+$/, '');
}

/** Deja solo dígitos con código de país. A los números de 10 dígitos les agrega el 52 de México. */
export function numeroDeWhatsapp(texto: string): string {
  const digitos = texto.replace(/\D/g, '').replace(/^00/, '');
  if (digitos.length === 10) return `52${digitos}`;
  return /^521\d{10}$/.test(digitos) ? `52${digitos.slice(3)}` : digitos;
}

// Con centavos solo cuando los hay: $480 y $350.50.
const PESOS = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', trailingZeroDisplay: 'stripIfInteger' });
export const pesos = (precio: number | null): string => (precio === null ? 'A consultar' : PESOS.format(precio));
