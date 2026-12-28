import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import type { Catalog, Profile } from '@/lib/profile';

const mockCatalog: Catalog = {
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
      skills: [{ id: 'pintura', name_pt: 'Pintura', name_es: 'Pintura' }],
    },
  ],
};
const mockSave = jest.fn(async (profile: Profile) => profile);

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { user: { id: '1' } } }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
  },
}));
jest.mock('@/lib/profile', () => ({
  ...jest.requireActual('@/lib/profile'),
  fetchCatalog: async () => mockCatalog,
  fetchProfile: async () => null,
  fetchDistances: async () => [
    { to_zone: 'plano-piloto', km: 0 },
    { to_zone: 'gama', km: 27 },
  ],
  saveProfile: (profile: Profile) => mockSave(profile),
}));

const press = async (name: string | RegExp) => fireEvent.press(await screen.findByRole('button', { name }));

it('en el teléfono, un profesional completa su registro y ve su perfil', async () => {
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
  expect(await screen.findByText('Você veria empregos em: Plano Piloto.')).toBeOnTheScreen();
  await press('Continuar');

  await press('Segunda, Manhã');
  await press('Concluir');

  await waitFor(() => expect(screen).toHavePathname('/perfil'));
  expect(await screen.findByRole('heading', { name: 'Ana Souza' })).toBeOnTheScreen();
  expect(mockSave).toHaveBeenCalledWith({
    role: 'worker',
    fullName: 'Ana Souza',
    birthDate: '31/12/1990',
    zoneId: 'plano-piloto',
    about: '',
    maxDistanceKm: 10,
    skills: { pintura: 'advanced' },
    availability: ['1-morning'],
    kind: 'person',
    companyName: '',
  });
});
