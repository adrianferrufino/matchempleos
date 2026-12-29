import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { deal } from '@/testing/deal';
import { catalogRows, fakeServer } from '@/testing/server';

const rows: Record<string, unknown[]> = {
  ...catalogRows,
  profiles: [
    {
      role: 'worker',
      full_name: 'Ana Souza',
      worker_profiles: { zone_id: 'gama', max_distance_km: 20, about: '', worker_skills: [], worker_availability: [] },
    },
  ],
};
const mockServer = fakeServer(rows);
jest.mock('@/lib/supabase', () => ({ supabase: mockServer, server: () => mockServer }));
jest.mock('@/lib/check-in'); // No es algo que haga la persona.

const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const toggleBlock = async () => fireEvent.press(await screen.findByRole('switch', { name: /^Bloquear esta pessoa/ }));
const open = (path: string) => renderRouter('src/app', { initialUrl: path });

beforeEach(() => mockServer.rpc.mockClear());

it('en el teléfono, si se corta después de denunciar, al reintentar no se repite la denuncia', async () => {
  await open('/denunciar?alvo=negotiation&id=negociacao&pessoa=2');
  await press('Enviar denúncia');
  expect(await screen.findByRole('alert')).toHaveTextContent('Escolha um motivo ou marque o bloqueio.');
  await press('Outro motivo');
  expect(screen.getByRole('alert')).toHaveTextContent('Conte o que aconteceu, para a gente poder analisar.');
  await fireEvent.changeText(screen.getByLabelText('Conte o que aconteceu'), 'Não apareceu.');
  expect(screen.queryByRole('alert')).toBeNull();
  await toggleBlock();

  const answer = mockServer.rpc.getMockImplementation()!;
  mockServer.rpc
    .mockImplementationOnce(answer)
    .mockReturnValueOnce({ throwOnError: () => Promise.reject(new Error('sin conexión')) });
  await press('Denunciar e bloquear');
  expect(await screen.findByRole('alert')).toHaveTextContent(/^Não foi possível enviar\./);
  await press('Denunciar e bloquear');
  expect(await screen.findByRole('heading', { name: 'Denúncia enviada' })).toBeOnTheScreen();
  const report = {
    p_id: expect.stringMatching(/^[0-9a-f-]{36}$/),
    p_target: 'negotiation',
    p_target_id: 'negociacao',
    p_reason: 'other',
    p_details: 'Não apareceu.',
  };
  const { calls } = mockServer.rpc.mock;
  const block = ['block', { p_user_id: '2' }];
  expect(calls).toEqual([['report', report], block, ['report', report], block]);
  expect(calls[0]).toEqual(calls[2]); // El mismo id.
});

it('en el teléfono, se puede bloquear a alguien sin denunciar nada', async () => {
  await open('/denunciar?alvo=job&id=trabalho&pessoa=2');
  await toggleBlock();
  await press('Bloquear');
  expect(await screen.findByRole('heading', { name: 'Pessoa bloqueada' })).toBeOnTheScreen();
  expect(mockServer.rpc.mock.calls).toEqual([['block', { p_user_id: '2' }]]);
});

it('en el teléfono, de una calificación no se sabe a quién bloquear', async () => {
  await open('/denunciar?alvo=rating&id=avaliacao');
  expect(await screen.findByRole('heading', { name: 'Denunciar' })).toBeOnTheScreen();
  expect(screen.queryByRole('switch')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Não pagou o combinado' })).toBeNull();
});

it('en el teléfono, a quien borró su cuenta se lo puede denunciar pero no bloquear', async () => {
  rows.deals = [{ ...deal, other_name: null }];
  await open('/negociacao?id=negociacao');
  await fireEvent.press(await screen.findByRole('link', { name: 'Denunciar' }));
  expect(await screen.findByRole('button', { name: 'Não pagou o combinado' })).toBeOnTheScreen();
  expect(screen.queryByRole('switch')).toBeNull();
});
