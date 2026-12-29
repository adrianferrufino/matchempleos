import { expect, type Browser, type Page } from '@playwright/test';

import { PASSWORD } from './api';

/** Lo que está en uso. Las pestañas que no se ven siguen en la página, con `inert`. */
const inUse = (page: Page) => page.locator(':not([inert] *)');

export const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true }).and(inUse(page));
export const link = (page: Page, name: string | RegExp) =>
  page.getByRole('link', { name, exact: true }).and(inUse(page));

export const press = (page: Page, name: string | RegExp) => button(page, name).click();
export const follow = (page: Page, name: string | RegExp) => link(page, name).click();

export const title = (page: Page, name: string) =>
  expect(page.getByRole('heading', { level: 1, name, exact: true }).and(inUse(page))).toBeVisible();

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await press(page, 'Entrar');
}

/** Entra con una cuenta que ya tiene perfil. */
export async function enter(page: Page, { email }: { email: string }) {
  await page.goto('/entrar');
  await signIn(page, email);
  await title(page, 'Trabalhos');
}

/** Una ventana por cuenta, cada una con su sesión. */
export const openPages = (browser: Browser, ...accounts: { email: string }[]) =>
  Promise.all(
    accounts.map(async (account) => {
      const page = await browser.newPage({ locale: 'pt-BR' });
      await enter(page, account);
      return page;
    }),
  );
