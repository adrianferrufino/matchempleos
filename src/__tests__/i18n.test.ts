import { pickLanguage } from '@/i18n';

it.each([
  { caso: 'portugués si no conoce ningún idioma del dispositivo', saved: null, device: ['en'], expected: 'pt' },
  { caso: 'el idioma del dispositivo', saved: null, device: ['es'], expected: 'es' },
  { caso: 'el primero del dispositivo que tenga la app', saved: null, device: ['en', 'es', 'pt'], expected: 'es' },
  { caso: 'la elección guardada antes que el dispositivo', saved: 'pt', device: ['es'], expected: 'pt' },
  { caso: 'el dispositivo si lo guardado no es válido', saved: 'fr', device: ['es'], expected: 'es' },
])('elige $caso', ({ saved, device, expected }) => {
  expect(pickLanguage(saved, device)).toBe(expected);
});
