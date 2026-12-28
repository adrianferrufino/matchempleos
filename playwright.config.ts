import { defineConfig, devices } from '@playwright/test';

const development = 'http://localhost:4174';
const published = 'http://localhost:4173';

// Sin servidor de Supabase, para que el resultado no dependa del .env.local de cada quien.
const env = { EXPO_PUBLIC_SUPABASE_URL: '', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '' };

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  // La primera visita en desarrollo espera a que se compile la app.
  timeout: 90_000,
  expect: { timeout: 30_000 },
  use: devices['Pixel 7'],
  projects: [
    { name: 'desarrollo', use: { baseURL: development } },
    { name: 'publicada', use: { baseURL: published } },
  ],
  webServer: [
    { command: 'npx expo start --port 4174', url: `${development}/status`, env },
    {
      command: 'npx expo export --platform web && npx expo serve --port 4173',
      url: published,
      timeout: 180_000,
      env,
    },
  ],
});
