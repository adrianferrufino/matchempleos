import { renderHook, waitFor } from '@testing-library/react-native';

import { useServerStatus } from '@/lib/use-server-status';

const mockRpc = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: (name: string) => mockRpc(name) } }));

it('indica que está conectado cuando el servidor responde', async () => {
  mockRpc.mockResolvedValue({ data: 'ok', error: null });
  const { result } = await renderHook(() => useServerStatus());
  await waitFor(() => expect(result.current).toBe('connected'));
  expect(mockRpc).toHaveBeenCalledWith('ping');
});

it('indica el fallo y deja el motivo en la consola', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation();
  mockRpc.mockResolvedValue({ data: null, error: { message: 'sin red' } });
  const { result } = await renderHook(() => useServerStatus());
  await waitFor(() => expect(result.current).toBe('failed'));
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('sin red'));
});
