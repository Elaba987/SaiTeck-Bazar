import { expect, test } from 'vitest';
import { numeroDeWhatsapp, pesos, separarLista, sinAcentos, usuarioDeRed } from './textos';

test('separa listas sin huecos ni repetidos', () => {
  expect(separarLista(' S, M ,, m, XL,')).toEqual(['S', 'M', 'XL']);
  expect(separarLista('')).toEqual([]);
});

test('entiende usuarios y direcciones de redes', () => {
  expect(usuarioDeRed('@lupita.mx')).toBe('lupita.mx');
  expect(usuarioDeRed('https://www.instagram.com/lupita.mx/?hl=es')).toBe('lupita.mx');
  expect(usuarioDeRed('tiktok.com/@lupita')).toBe('lupita');
  expect(usuarioDeRed('https://www.facebook.com/profile.php?id=1000123&sk=about')).toBe('profile.php?id=1000123');
  expect(usuarioDeRed('https://m.facebook.com/people/Lupita/1000123/')).toBe('people/Lupita/1000123');
});

test('normaliza números de WhatsApp', () => {
  expect(numeroDeWhatsapp('231 123 4567')).toBe('522311234567');
  expect(numeroDeWhatsapp('+52 1 231 123 4567')).toBe('522311234567');
  expect(numeroDeWhatsapp('+1 (415) 555-0100')).toBe('14155550100');
});

test('muestra precios en pesos', () => {
  expect(pesos(1250)).toBe('$1,250');
  expect(pesos(350.5)).toBe('$350.50');
  expect(pesos(null)).toBe('A consultar');
});

test('busca sin acentos ni mayúsculas', () => {
  expect(sinAcentos('Pantalón ÑANDÚ')).toBe('pantalon nandu');
});
