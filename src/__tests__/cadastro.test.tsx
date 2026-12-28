import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { catalogRows, fakeServer } from '@/testing/server';

const mockServer = fakeServer(catalogRows);
jest.mock('@/lib/supabase', () => ({ supabase: mockServer, server: () => mockServer }));

const press = async (name: string | RegExp) => fireEvent.press(await screen.findByRole('button', { name }));

it('en el teléfono, un profesional completa su registro y llega a los trabajos', async () => {
  await renderRouter('src/app', { initialUrl: '/cadastro' });
  await press(/Quero trabalhar/);

  await fireEvent.changeText(await screen.findByLabelText('Nome e sobrenome'), 'Ana Souza');
  await fireEvent.changeText(screen.getByLabelText('Data de nascimento'), '31121990');
  await press('Continuar');

  await press('Obras e reparos');
  await press('Pintura');
  await press('Continuar');
  expect(await screen.findByRole('alert')).toHaveTextContent('Escolha seu nível em: Pintura.');
  await press(/^Avançado/);
  expect(screen.getByRole('button', { name: 'Pintura' })).toBeSelected();
  await press('Continuar');

  await fireEvent.changeText(await screen.findByLabelText('Buscar região'), 'ASA SUL');
  expect(screen.queryByRole('button', { name: 'Gama' })).toBeNull();
  await press(/^Plano Piloto/);
  await press('10 km');
  expect(await screen.findByText('Você veria trabalhos em: Plano Piloto.')).toBeOnTheScreen();
  await press('Continuar');

  await press('Segunda, Manhã');
  await press('Concluir');

  await waitFor(() => expect(screen).toHavePathname('/trabalhos'));
  expect(await screen.findByText(/^Nenhum trabalho novo combina com seu perfil/)).toBeOnTheScreen();
  expect(mockServer.rpc).toHaveBeenCalledWith('save_worker_profile', {
    p_full_name: 'Ana Souza',
    p_birth_date: '1990-12-31',
    p_zone_id: 'plano-piloto',
    p_about: '',
    p_max_distance_km: 10,
    p_skills: [{ skill_id: 'pintura', level: 'advanced' }],
    p_availability: [{ weekday: '1', shift: 'morning' }],
  });

  await fireEvent.press(screen.getByRole('link', { name: 'Perfil' }));
  expect(await screen.findByRole('heading', { name: 'Ana Souza' })).toBeOnTheScreen();
});
