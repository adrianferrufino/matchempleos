// El almacenamiento del teléfono (expo-sqlite) es código nativo y no existe en Jest: aquí se guarda en memoria.
jest.mock('expo-sqlite/localStorage/install', () => ({}));

const saved = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
    removeItem: (key: string) => void saved.delete(key),
  },
});

// Los avisos del teléfono también son código nativo. Los prueba `avisos-telefono.test.tsx`.
jest.mock('expo-notifications', () => ({
  setNotificationHandler: () => {},
  useLastNotificationResponse: () => null,
}));
