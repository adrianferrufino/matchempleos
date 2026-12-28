import { formatDate, isAdult, isEmail, parseDate, simplify } from '@/lib/validation';

it('pone las barras mientras se escribe la fecha', () => {
  expect(['3', '311', '31/1', '31121990', '31/12/19905'].map(formatDate)).toEqual([
    '3',
    '31/1',
    '31/1',
    '31/12/1990',
    '31/12/1990',
  ]);
});

it('solo acepta fechas que existen', () => {
  expect(parseDate('31/12/1990')).toBe('1990-12-31');
  expect(parseDate('29/02/2004')).toBe('2004-02-29');
  for (const text of ['', '31/12/90', '29/02/2005', '31/04/1990', '12/31/1990', '01/01/1890']) {
    expect(parseDate(text)).toBeNull();
  }
});

it('exige 18 años cumplidos, contando el día del cumpleaños', () => {
  const today = new Date(2027, 2, 5);
  expect(isAdult('2009-03-05', today)).toBe(true);
  expect(isAdult('2009-03-06', today)).toBe(false);
});

it('reconoce correos y compara textos sin tildes ni mayúsculas', () => {
  expect(isEmail('ana@exemplo.com')).toBe(true);
  expect(isEmail('ana@exemplo')).toBe(false);
  expect(isEmail('ana maria@exemplo.com')).toBe(false);
  expect(simplify('Ceilândia')).toBe('ceilandia');
  expect(simplify('São Sebastião')).toBe('sao sebastiao');
});
