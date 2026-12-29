import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { addDays, today } from '@/lib/schedule';
import { catalogRows, fakeServer } from '@/testing/server';

const rows: Record<string, unknown[]> = { ...catalogRows };
const mockServer = fakeServer(rows);
jest.mock('@/lib/supabase', () => ({ supabase: mockServer, server: () => mockServer }));

const press = async (name: string | RegExp) => fireEvent.press(await screen.findByRole('button', { name }));

const nextWeek = addDays(today(), 7);
const job = {
  id: 'a',
  zone_id: 'gama',
  starts_on: nextWeek,
  ends_on: nextWeek,
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  starts_at: '08:00:00',
  ends_at: '17:00:00',
  begins_at: `${nextWeek}T11:00:00Z`,
  pay_unit: 'day',
  pay_cents: 18000,
  details: '',
  job_skills: [{ skill_id: 'pintura', level: 'basic', required: true }],
  deals: [],
};

it('en el teléfono, un profesional responde a una tarjeta y puede deshacerlo', async () => {
  rows.profiles = [
    {
      role: 'worker',
      full_name: 'Ana Souza',
      worker_profiles: {
        zone_id: 'gama',
        max_distance_km: 20,
        about: '',
        worker_skills: [{ skill_id: 'pintura', level: 'advanced' }],
        worker_availability: [{ weekday: 1, shift: 'morning' }],
      },
    },
  ];
  rows.offers = [
    {
      ...job,
      employer_name: 'Buffet Ipê',
      open: true,
      compatible: true,
      status: 'pending',
      score: 100,
      km: 0,
      too_far: false,
      missing_skills: [],
      missing_slots: [],
    },
  ];
  await renderRouter('src/app', { initialUrl: '/' });
  expect(await screen.findByRole('heading', { name: 'Pintura' })).toBeOnTheScreen();
  expect(screen.getByText('R$ 180 por dia')).toBeOnTheScreen();
  expect(screen.getByText('Pedem: Básico · Você: Avançado')).toBeOnTheScreen();

  await press('Tenho interesse');
  expect(await screen.findByText('Interesse enviado: Pintura.')).toBeOnTheScreen();
  expect(mockServer.rpc).toHaveBeenLastCalledWith('decide', { p_job_id: 'a', p_status: 'interested' });

  await press('Desfazer');
  await waitFor(() =>
    expect(mockServer.rpc).toHaveBeenLastCalledWith('decide', { p_job_id: 'a', p_status: 'pending' }),
  );
});

it('en el teléfono, un contratante publica un trabajo parecido a otro', async () => {
  rows.profiles = [
    {
      role: 'employer',
      full_name: 'Carla Dias',
      employer_profiles: { zone_id: 'gama', about: '', kind: 'person', company_name: null },
    },
  ];
  rows.jobs = [{ ...job, closed_at: null, notified_count: 3, matches: [{ count: 0 }] }];
  await renderRouter('src/app', { initialUrl: '/publicar/servicos?parecido=a' });
  expect(await screen.findByRole('button', { name: 'Pintura' })).toBeSelected();
  await press('Continuar');

  await press('Continuar');
  expect(await screen.findByText('Escolha o dia no calendário.')).toBeOnTheScreen();
  // La semana que viene puede caer en el mes siguiente.
  const label = new Date(nextWeek).toLocaleDateString('pt-BR', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  if (!screen.queryByRole('button', { name: label })) await press('Próximo mês');
  await press(label);
  await fireEvent.changeText(screen.getByLabelText('Começa às'), '7');
  await press('Continuar');

  expect(await screen.findByLabelText('Valor por dia, em reais')).toHaveDisplayValue('180,00');
  await press('Continuar');
  expect(await screen.findByRole('heading', { name: 'Confira antes de publicar' })).toBeOnTheScreen();
  await press('Publicar');

  await waitFor(() => expect(screen).toHavePathname('/trabalho'));
  expect(mockServer.rpc).toHaveBeenLastCalledWith('publish_job', {
    p_id: expect.stringMatching(/^[0-9a-f-]{36}$/),
    p_zone_id: 'gama',
    p_starts_on: nextWeek,
    p_ends_on: nextWeek,
    p_weekdays: expect.any(Array),
    p_starts_at: '07:00',
    p_ends_at: '17:00',
    p_pay_unit: 'day',
    p_pay_cents: 18000,
    p_details: '',
    p_skills: job.job_skills,
  });
  expect(await screen.findByText('Avisamos 3 profissionais compatíveis.')).toBeOnTheScreen();
});
