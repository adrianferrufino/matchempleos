const mockCrypto = globalThis.crypto;

jest.mock('expo-crypto', () => ({
  getRandomValues: (values: Uint32Array<ArrayBuffer>) => mockCrypto.getRandomValues(values),
  randomUUID: () => mockCrypto.randomUUID(),
  digest: (algorithm: string, data: BufferSource) => mockCrypto.subtle.digest(algorithm, data),
}));

jest.mock('expo-linking', () => ({ createURL: (path: string) => `matchempleos://${path}` }));

it('en el teléfono, el enlace del correo queda protegido con SHA-256', async () => {
  Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true, writable: true });
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'http://servidor.test';
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'clave';
  const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ id: '1', email: 'ana@exemplo.com' }));

  // Se carga aquí porque lee la configuración al importarse.
  const { signUp } = jest.requireActual<typeof import('@/lib/auth')>('@/lib/auth');
  expect(await signUp('ana@exemplo.com', 'uma-senha-boa')).toBeNull();

  const [url, request] = fetch.mock.calls.find(([address]) => String(address).includes('/signup'))!;
  expect(new URL(String(url)).searchParams.get('redirect_to')).toBe('matchempleos:///entrar');
  expect(JSON.parse(String(request?.body))).toMatchObject({
    code_challenge_method: 's256',
    code_challenge: expect.stringMatching(/^[\w-]{43}$/),
  });
});
