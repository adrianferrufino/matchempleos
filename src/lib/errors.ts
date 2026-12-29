/** El código con que el servidor explica un error. Si falló la conexión, no hay. */
export function codeOf(error: Error) {
  return 'code' in error ? String(error.code) : '';
}
