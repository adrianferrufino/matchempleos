const ADULT_AGE = 18;
export const MIN_PASSWORD_LENGTH = 8; // Igual que `minimum_password_length` en supabase/config.jsonc.

export function isEmail(text: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
}

/** Pone las barras mientras se escribe: "31121990" → "31/12/1990". */
export function formatDate(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}

/** "31/12/1990" → "1990-12-31", o null si esa fecha no existe. */
export function parseDate(text: string) {
  const [day, month, year] = text.split('/');
  const iso = `${year}-${month}-${day}`;
  if (!/^(19|20)\d\d-\d\d-\d\d$/.test(iso)) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  // El 31 de febrero da una fecha inválida o salta a marzo, según el motor de JavaScript.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null;
}

/** La base de datos lo vuelve a comprobar con la hora de Brasil. */
export function isAdult(isoDate: string, today = new Date()) {
  const [year, month, day] = [today.getFullYear() - ADULT_AGE, today.getMonth() + 1, today.getDate()];
  return isoDate <= `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Para buscar sin importar tildes ni mayúsculas. */
export function simplify(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Los dígitos de un teléfono, sin el 0 o el +55 que algunos escriben antes del DDD. */
function phoneDigits(text: string) {
  const digits = text.replace(/\D/g, '').replace(/^0+/, '');
  return (digits.length > 11 ? digits.replace(/^55/, '') : digits).slice(0, 11);
}

/** Separa las partes mientras se escribe: "61999998888" → "(61) 99999-8888". */
export function formatPhone(text: string) {
  const digits = phoneDigits(text);
  const number = digits.slice(2);
  if (!number) return digits;
  const cut = /^[7-9]/.test(number) ? 5 : 4; // Los celulares tienen un dígito más que los fijos.
  return `(${digits.slice(0, 2)}) ${[number.slice(0, cut), number.slice(cut)].filter(Boolean).join('-')}`;
}

/** "(61) 99999-8888" → "61999998888", o null si no es un teléfono de Brasil. La misma regla está en la tabla `contacts`. */
export function parsePhone(text: string) {
  const digits = phoneDigits(text);
  return /^[1-9]{2}([7-9]\d{8}|[2-6]\d{7})$/.test(digits) ? digits : null;
}
