import { expect, test } from 'vitest';
import { aEnlace, problemaDeEnlace } from './enlace';

test('convierte nombres en enlaces', () => {
  expect(aEnlace('Panadería Doña Lupita')).toBe('panaderia-dona-lupita');
  expect(aEnlace('  ¡Café & Té! 24/7 ✦ ')).toBe('cafe-te-24-7');
  expect(aEnlace('✦')).toBe('');
});

test('un enlace recortado sigue siendo válido', () => {
  const enlace = aEnlace('a'.repeat(39) + ' bcd');
  expect(enlace).toBe('a'.repeat(39));
  expect(problemaDeEnlace(enlace)).toBeNull();
});

test('rechaza enlaces que no sirven', () => {
  for (const malo of ['', 'admin', 'Lupita', 'doña', 'a--b', '-a', 'a/b', 'a'.repeat(41)]) {
    expect(problemaDeEnlace(malo), malo).not.toBeNull();
  }
});
