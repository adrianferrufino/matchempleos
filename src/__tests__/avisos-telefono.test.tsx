import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import { deal } from '@/testing/deal';
import { catalogRows, fakeServer } from '@/testing/server';

const worker = {
  role: 'worker',
  full_name: 'Ana Souza',
  worker_profiles: { zone_id: 'gama', max_distance_km: 20, about: '', worker_skills: [], worker_availability: [] },
};
const chosen = { id: 'm', sender_id: '2', kind: 'chosen', body: '', created_at: '2027-01-02T12:00:00Z', proposals: null };
const mockServer = fakeServer({ ...catalogRows, profiles: [worker], deals: [deal], messages: [chosen] });
jest.mock('@/lib/supabase', () => ({ supabase: mockServer, server: () => mockServer }));

// Como en una versión instalada, con la app ya registrada en Expo. Jest se hace pasar por Expo Go.
jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: () => false }));
jest.mock('expo-constants', () => {
  const constants = jest.requireActual('expo-constants');
  constants.default.expoConfig.extra = { eas: { projectId: 'proyecto' } };
  return constants;
});

const mockToken = 'ExponentPushToken[ana]';
const mockPhone = { granted: false, canAskAgain: true, opened: null as object | null };
const mockSetHandler = jest.fn();
jest.mock('expo-notifications', () => ({
  setNotificationHandler: (handler: object) => mockSetHandler(handler),
  getPermissionsAsync: async () => ({ ...mockPhone }),
  requestPermissionsAsync: async () => void (mockPhone.granted = true),
  getExpoPushTokenAsync: async () => ({ data: mockToken }),
  useLastNotificationResponse: () => mockPhone.opened,
  clearLastNotificationResponse: () => void (mockPhone.opened = null),
}));

const notice = (path: string) => ({ request: { content: { data: { path } } } });
const path = '/negociacao?id=negociacao';
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const calls = () => mockServer.rpc.mock.calls;

beforeEach(() => mockServer.rpc.mockClear());

it('activar los avisos registra el teléfono, y salir de la cuenta lo olvida', async () => {
  await renderRouter('src/app', { initialUrl: '/avisos' });
  await press('Ativar avisos');
  await waitFor(() => expect(screen.queryByText('Avisos no celular')).not.toBeOnTheScreen());
  expect(calls()).toEqual([
    ['check_in', { p_language: 'pt', p_push_token: undefined }],
    ['check_in', { p_language: 'pt', p_push_token: mockToken }],
  ]);

  await fireEvent.press(screen.getByRole('link', { name: 'Perfil' }));
  mockServer.rpc.mockReturnValueOnce({ throwOnError: () => Promise.reject(new Error('sin conexión')) });
  await press('Sair');
  await waitFor(() => expect(mockServer.auth.signOut).toHaveBeenCalledTimes(1)); // Se sale aunque eso falle.
  expect(calls().at(-1)).toEqual(['forget_device', { p_push_token: mockToken }]);
});

it('si la persona apagó los avisos en los ajustes, ese teléfono deja de recibirlos', async () => {
  Object.assign(mockPhone, { granted: false, canAskAgain: false });
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  await renderRouter('src/app', { initialUrl: '/avisos' });
  await press('Abrir configurações');
  await waitFor(() => expect(openSettings).toHaveBeenCalled());
  expect(calls().slice(0, 2)).toEqual([
    ['forget_device', { p_push_token: mockToken }],
    ['check_in', { p_language: 'pt', p_push_token: undefined }],
  ]);
});

it('tocar un aviso abre lo que anuncia, y mientras se mira no se muestra otro igual', async () => {
  mockPhone.opened = { notification: notice(path) };
  await renderRouter('src/app', { initialUrl: '/' });
  expect(await screen.findByRole('heading', { name: 'Negociação com Carla' })).toBeOnTheScreen();

  const [{ handleNotification }] = mockSetHandler.mock.calls[0];
  expect(await handleNotification(notice(path))).toMatchObject({ shouldShowBanner: false, shouldPlaySound: false });
  expect(await handleNotification(notice('/trabalho?id=outro'))).toMatchObject({ shouldShowBanner: true });

  await press('Voltar');
  expect(await screen.findByRole('heading', { name: 'Trabalhos' })).toBeOnTheScreen();
});

it('el aviso que resume varios abre la lista', async () => {
  mockPhone.opened = { notification: notice('/avisos') };
  await renderRouter('src/app', { initialUrl: path });
  await waitFor(() => expect(screen).toHavePathname('/avisos'));
  expect(await screen.findByRole('heading', { name: 'Avisos' })).toBeOnTheScreen();
  expect(screen.queryByRole('heading', { name: 'Negociação com Carla' })).not.toBeOnTheScreen();
});
