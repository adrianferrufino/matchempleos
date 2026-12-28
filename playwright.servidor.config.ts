import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://localhost:4175';

// Necesita `npx supabase start`. La dirección y la clave son las mismas en toda instalación local de Supabase.
const env = {
  EXPO_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH',
};

export default defineConfig({
  testDir: 'e2e-servidor',
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: { ...devices['Pixel 7'], baseURL },
  webServer: {
    command: 'npx expo export --platform web --output-dir dist-servidor && npx expo serve dist-servidor --port 4175',
    url: baseURL,
    timeout: 180_000,
    env,
  },
});
