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
});
