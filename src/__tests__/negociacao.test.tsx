import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { deal, proposal } from '@/testing/deal';
import { catalogRows, fakeServer } from '@/testing/server';

const rows: Record<string, unknown[]> = { ...catalogRows };
const mockServer = fakeServer(rows);
jest.mock('@/lib/supabase', () => ({ supabase: mockServer, server: () => mockServer }));
jest.mock('@/lib/check-in'); // No es algo que haga la persona.

const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const fill = async (label: string, text: string) => fireEvent.changeText(await screen.findByLabelText(label), text);

const worker = {
  role: 'worker',
  full_name: 'Ana Souza',
  worker_profiles: {
    zone_id: 'gama',
    max_distance_km: 20,
    about: '',
    worker_skills: [{ skill_id: 'pintura', level: 'advanced' }],
    worker_availability: [{ weekday: 1, shift: 'morning' }],
  },
};
const employer = {
  role: 'employer',
  full_name: 'Carla Dias',
  employer_profiles: { zone_id: 'gama', about: '', kind: 'person', company_name: null },
};
const uuid = expect.stringMatching(/^[0-9a-f-]{36}$/);

beforeEach(() => mockServer.rpc.mockClear());

it('en el teléfono, un mensaje que no salió queda a la vista y se vuelve a mandar', async () => {
  rows.profiles = [worker];
  rows.deals = [deal];
  rows.messages = [{ id: 'm', sender_id: '2', kind: 'chosen', body: '', created_at: '2027-01-02T12:00:00Z', proposals: null }];
  await renderRouter('src/app', { initialUrl: '/negociacao?id=negociacao' });
  expect(await screen.findByRole('heading', { name: 'Negociação com Carla' })).toBeOnTheScreen();
  expect(await screen.findByText(/^Carla escolheu você\./)).toBeOnTheScreen();

  mockServer.rpc.mockReturnValueOnce({ throwOnError: () => Promise.reject(new Error('sin conexión')) });
  await fill('Mensagem', '  Bom dia!\n');
  await press('Enviar');
  expect(await screen.findByText('Não foi enviada.')).toBeOnTheScreen();
  expect(screen.getByText('Bom dia!')).toBeOnTheScreen();
  expect(screen.getByLabelText('Mensagem')).toHaveDisplayValue('');

  await press('Tentar de novo');
  await waitFor(() => expect(screen.queryByText('Não foi enviada.')).not.toBeOnTheScreen());
  const message = ['send_message', { p_id: uuid, p_negotiation_id: 'negociacao', p_body: 'Bom dia!' }];
  expect(mockServer.rpc.mock.calls).toEqual([message, message]);
  expect(mockServer.rpc.mock.calls[0]).toEqual(mockServer.rpc.mock.calls[1]); // El mismo id: no se repite.
});

it('en el teléfono, un profesional ve qué cambió y acepta dejando su teléfono', async () => {
  rows.profiles = [worker];
  rows.deals = [{ ...deal, proposals: proposal, proposal_id: 'proposta', proposed_by: '2' }];
  await renderRouter('src/app', { initialUrl: '/condicoes?id=negociacao' });
  expect(await screen.findByText('R$ 200 por dia')).toBeOnTheScreen();
  expect(screen.getByText('Mudou o pagamento')).toBeOnTheScreen();
  expect(screen.getByText('Publicado: R$ 180 por dia')).toBeOnTheScreen();
  expect(screen.queryByText('Mudou o horário')).not.toBeOnTheScreen();
  expect(screen.queryByLabelText('Endereço do trabalho')).not.toBeOnTheScreen();

  await press('Aceitar e fechar acordo');
  expect(await screen.findAllByText('Digite um telefone com DDD, como (61) 99999-9999.')).toHaveLength(2);
  expect(mockServer.rpc).not.toHaveBeenCalled();

  await fill('Seu telefone, com DDD', '61999998888');
  await press('Aceitar e fechar acordo');
  await waitFor(() =>
    expect(mockServer.rpc).toHaveBeenLastCalledWith('accept_proposal', {
      p_proposal_id: 'proposta',
      p_phone: '61999998888',
      p_address: undefined,
    }),
  );
});

it('en el teléfono, quien contrata propone otro pago y dice dónde es', async () => {
  rows.profiles = [employer];
  rows.deals = [{ ...deal, worker_id: '3', employer_id: '1', other_name: 'Ana Souza' }];
  rows.messages = [];
  await renderRouter('src/app', { initialUrl: '/proposta?id=negociacao' });
  expect(await screen.findByLabelText('Valor por dia, em reais')).toHaveDisplayValue('180,00');
  await fill('Valor por dia, em reais', '20000');
  await fill('Seu telefone, com DDD', '6133334444');
  await fill('Endereço do trabalho', 'QI 9, casa 12');
  await press('Enviar proposta');

  await waitFor(() => expect(screen).toHavePathname('/negociacao'));
  expect(mockServer.rpc).toHaveBeenLastCalledWith('propose', {
    p_id: uuid,
    p_negotiation_id: 'negociacao',
    p_starts_on: proposal.starts_on,
    p_ends_on: proposal.ends_on,
    p_weekdays: proposal.weekdays,
    p_starts_at: '08:00',
    p_ends_at: '17:00',
    p_pay_unit: 'day',
    p_pay_cents: 20000,
    p_phone: '6133334444',
    p_address: 'QI 9, casa 12',
  });
});

const agreed = { ...deal, status: 'agreed', proposals: proposal, proposal_id: 'proposta', finishes_at: proposal.finishes_at };
const finished = {
  ...agreed,
  finishes_at: new Date(Date.now() - 60_000).toISOString(),
  rate_until: new Date(Date.now() + 86_400_000).toISOString(),
};

it('en el teléfono, antes de cancelar un acuerdo se avisa qué consecuencia tiene', async () => {
  rows.profiles = [worker];
  rows.deals = [agreed];
  await renderRouter('src/app', { initialUrl: '/condicoes?id=negociacao' });
  await press('Cancelar acordo');
  expect(
    await screen.findByText(/^Cancelar o acordo com Carla\? O cancelamento aparece no seu perfil, e Carla pode avaliar você\.$/),
  ).toBeOnTheScreen();
  await press('Não');
  expect(screen.queryByText(/^Cancelar o acordo com/)).not.toBeOnTheScreen();
  expect(mockServer.rpc).not.toHaveBeenCalled();

  await press('Cancelar acordo');
  await press('Sim, cancelar');
  await waitFor(() => expect(mockServer.rpc).toHaveBeenLastCalledWith('cancel_deal', { p_negotiation_id: 'negociacao' }));
});

it('en el teléfono, cuando el trabajo termina se califica con estrellas y un comentario', async () => {
  rows.profiles = [worker];
  rows.deals = [finished];
  rows.messages = [];
  rows.ratings = [];
  await renderRouter('src/app', { initialUrl: '/negociacao?id=negociacao' });
  expect(await screen.findByText('Trabalho feito · Você pode avaliar')).toBeOnTheScreen();
  await fireEvent.press(await screen.findByText('Avaliar Carla'));

  await press('Enviar avaliação');
  expect(await screen.findByText('Escolha de 1 a 5 estrelas.')).toBeOnTheScreen();
  expect(mockServer.rpc).not.toHaveBeenCalled();
  await press('4 estrelas: Bom');
  await fill('Comentário (opcional)', 'Pagou no dia.');

  mockServer.rpc.mockReturnValueOnce({
    throwOnError: () => Promise.reject(Object.assign(new Error(), { code: 'PT422', details: 'bobo' })),
  });
  await press('Enviar avaliação');
  expect(await screen.findByText('A palavra “bobo” não é permitida aqui. Mude o texto e tente de novo.')).toBeOnTheScreen();

  await press('Enviar avaliação');
  await waitFor(() => expect(screen).toHavePathname('/negociacao'));
  const rating = ['rate', { p_id: uuid, p_negotiation_id: 'negociacao', p_stars: 4, p_comment: 'Pagou no dia.' }];
  expect(mockServer.rpc.mock.calls).toEqual([rating, rating]);
  expect(mockServer.rpc.mock.calls[0]).toEqual(mockServer.rpc.mock.calls[1]); // El mismo id: no se repite.
});
