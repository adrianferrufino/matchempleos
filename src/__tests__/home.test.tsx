import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

it('abre en portugués, cambia a español y recuerda la elección', async () => {
  await renderRouter('src/app');
  expect(screen.getByText(/^Trabalhos de poucos dias/)).toBeOnTheScreen();
  expect(screen.getByText('Servidor ainda não configurado')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Ver en español' }));

  expect(screen.getByText(/^Trabajos de pocos días/)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Ver em português' })).toBeOnTheScreen();
  expect(localStorage.getItem('language')).toBe('es');
});
