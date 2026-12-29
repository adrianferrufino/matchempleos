import { expect, test, type Page } from '@playwright/test';

/** Junta los errores y avisos de la consola, incluidos los de hidratación de React. */
function watchConsole(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(message.text());
  });
  return problems;
}

test.describe('navegador en portugués', () => {
  test.use({ locale: 'pt-BR' });

  test('abre en portugués y recuerda el cambio a español', async ({ page }) => {
    const problems = watchConsole(page);
    await page.goto('/');
    await expect(page).toHaveTitle('Match Empleos');
    await expect(page.getByText(/^Trabalhos de poucos dias/)).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');

    await page.getByRole('button', { name: 'Ver en español' }).click();
    await expect(page.getByText(/^Trabajos de pocos días/)).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');

    await page.reload();
    await expect(page.getByText(/^Trabajos de pocos días/)).toBeVisible();

    await page.getByRole('link', { name: 'Crear cuenta', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Crear cuenta' })).toBeVisible();
    await expect(page).toHaveTitle('Crear cuenta');
    expect(problems).toEqual([]);
  });

  test('explica por qué no sirve un enlace vencido', async ({ page }) => {
    const problems = watchConsole(page);
    await page.goto('/entrar?error=access_denied&error_code=otp_expired');
    await expect(page.getByRole('alert')).toHaveText('Esse link venceu ou já foi usado.');
    expect(problems).toEqual([]);
  });
});

test.describe('navegador en español', () => {
  test.use({ locale: 'es-MX' });

  test('abre en español', async ({ page }) => {
    const problems = watchConsole(page);
    await page.goto('/');
    await expect(page.getByText(/^Trabajos de pocos días/)).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    expect(problems).toEqual([]);
  });

  test('sin cuenta se leen las reglas, la privacidad y cómo borrar la cuenta', async ({ page }) => {
    const problems = watchConsole(page);
    await page.goto('/');
    for (const name of ['Reglas de uso', 'Privacidad', 'Borrar cuenta']) {
      await page.getByRole('link', { name, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
      await expect(page).toHaveTitle(name);
      await page.goBack();
    }
    expect(problems).toEqual([]);
  });
});
