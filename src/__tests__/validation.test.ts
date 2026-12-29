import { formatDate, formatPhone, isAdult, isEmail, parseDate, parsePhone, simplify } from '@/lib/validation';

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

it('separa las partes del teléfono mientras se escribe', () => {
  expect(['6', '61', '619', '61999998', '61999998888', '6133334444'].map(formatPhone)).toEqual([
    '6',
    '61',
    '(61) 9',
    '(61) 99999-8',
    '(61) 99999-8888',
    '(61) 3333-4444',
  ]);
});

it('entiende un teléfono con el 0 o el +55 adelante, y rechaza los que no son de Brasil', () => {
  for (const text of ['(61) 99999-8888', '061 99999 8888', '+55 61 99999-8888']) {
    expect(parsePhone(text)).toBe('61999998888');
  }
  expect(parsePhone('(61) 3333-4444')).toBe('6133334444');
  // Sin DDD, celular con un dígito menos, fijo con uno de más y DDD con un 0.
  for (const text of ['', '99999-8888', '(61) 9999-8888', '(61) 33333-4444', '(60) 99999-8888']) {
    expect(parsePhone(text)).toBeNull();
  }
});
