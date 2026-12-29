type Rows = Record<string, unknown[]>;

/** Acepta cualquier filtro u orden, y al final entrega siempre los mismos datos. */
function answer(data: unknown): unknown {
  return new Proxy(Promise.resolve({ data, error: null }), {
    get: (promise, method) => {
      if (method === 'then') return promise.then.bind(promise);
      return () => answer(method === 'maybeSingle' && Array.isArray(data) ? (data[0] ?? null) : data);
    },
  });
}

/** Un servidor de mentira para Jest, con la sesión abierta. No filtra: responde con todas las filas de la tabla. */
export function fakeServer(rows: Rows) {
  const channel = { on: () => channel, subscribe: () => channel };
  return {
    auth: {
      getSession: async () => ({ data: { session: { user: { id: '1', email: 'ana@exemplo.com' } } }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signOut: jest.fn(),
    },
    realtime: { setAuth: async () => {} },
    channel: () => channel,
    removeAllChannels: () => {},
    from: (table: string) => answer(rows[table] ?? []),
    rpc: jest.fn((_name: string, _params: object) => answer(null)),
  };
}

/** Un catálogo pequeño, con las tablas como las devuelve el servidor. */
export const catalogRows = {
  zones: [
    { id: 'gama', name: 'Gama', state: 'DF', allows_jobs: true, neighborhoods: '' },
    { id: 'plano-piloto', name: 'Plano Piloto', state: 'DF', allows_jobs: true, neighborhoods: 'Asa Sul, Asa Norte' },
    { id: 'luziania', name: 'Luziânia', state: 'GO', allows_jobs: false, neighborhoods: 'Jardim Ingá' },
  ],
  trades: [
    {
      id: 'obras-e-reparos',
      name_pt: 'Obras e reparos',
      name_es: 'Obras y reparaciones',
      skills: [
        { id: 'pintura', name_pt: 'Pintura', name_es: 'Pintura' },
        { id: 'alvenaria', name_pt: 'Alvenaria', name_es: 'Albañilería' },
      ],
    },
  ],
  minimum_wages: [
    { valid_from: '2026-01-01', hour_cents: 737 },
    { valid_from: '2027-01-01', hour_cents: 830 },
  ],
  zone_distances: [
    { to_zone: 'plano-piloto', km: 0 },
    { to_zone: 'gama', km: 27 },
  ],
};
