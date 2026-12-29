import { expect, test } from '@playwright/test';

import { createAccount, createEmployer, createWorker, markInterest } from './api';
import { button, follow, link, openPages, press, signIn, title } from './app';
import { suspend } from './base';

// Cada prueba usa servicios que ninguna otra usa, tampoco en los demás archivos: corren a la vez en la misma base.

test('un profesional denuncia y bloquea a quien lo eligió, y después lo desbloquea', async ({ browser, request }) => {
  const [office, ana] = await Promise.all([
    createEmployer(request, 'Pisos Paranoá'),
    createWorker(request, { p_full_name: 'Ana Souza', skills: ['pisos-e-azulejos'] }),
  ]);
  const jobId = await office.publish('pisos-e-azulejos');
  await markInterest(ana, jobId);
  await office.choose(jobId, ana);
  const [officePage, anaPage] = await openPages(browser, office, ana);
  await follow(officePage, 'Acordos');
  await expect(link(officePage, /^Ana Souza Pisos e azulejos/)).toBeVisible();

  await follow(anaPage, 'Acordos');
  await follow(anaPage, /^Pisos Paranoá Pisos e azulejos/);
  await follow(anaPage, 'Denunciar ou bloquear');
  await title(anaPage, 'Denunciar ou bloquear');
  await press(anaPage, 'Enviar denúncia');
  await expect(anaPage.getByRole('alert')).toHaveText('Escolha um motivo ou marque o bloqueio.');
  await press(anaPage, 'Golpe ou pedido de dinheiro');
  await anaPage.getByLabel('Conte mais (opcional)').fill('Pediu dinheiro adiantado.');
  await press(anaPage, /^Bloquear esta pessoa/);
  await press(anaPage, 'Denunciar e bloquear');
  await title(anaPage, 'Denúncia enviada');
  await press(anaPage, 'Continuar');
  await title(anaPage, 'Trabalhos');
  await expect(link(officePage, /^Ana Souza Pisos e azulejos .*Terminou sem acordo/)).toBeVisible();

  await anaPage.goto(`/trabalho?id=${jobId}`);
  await expect(anaPage.getByText('Este trabalho não está mais disponível.')).toBeVisible();
  await officePage.goto(`/trabalho?id=${jobId}`);
  await expect(link(officePage, /Ana Souza/)).toHaveCount(0);

  await anaPage.goto('/perfil');
  await follow(anaPage, /^Conta e ajuda/);
  await follow(anaPage, 'Pessoas bloqueadas');
  await expect(anaPage.getByText('Pisos Paranoá')).toBeVisible();
  await press(anaPage, 'Desbloquear Pisos Paranoá');
  await expect(anaPage.getByText('Você não bloqueou ninguém.')).toBeVisible();
  await anaPage.goto(`/trabalho?id=${jobId}`);
  await title(anaPage, 'Pisos e azulejos');
  await office.closeAll();
});

test('quien borra su cuenta sale de la app, y la otra persona se entera', async ({ browser, request }) => {
  const [office, ana] = await Promise.all([
    createEmployer(request, 'Consertos Ceilândia'),
    createWorker(request, { p_full_name: 'Ana Souza', skills: ['pequenos-reparos'] }),
  ]);
  const jobId = await office.publish('pequenos-reparos');
  await markInterest(ana, jobId);
  await office.agree(jobId, ana);
  const [officePage, anaPage] = await openPages(browser, office, ana);
  await follow(officePage, 'Acordos');
  await expect(link(officePage, /^Ana Souza Pequenos reparos Acordo fechado/)).toBeVisible();

  await anaPage.goto('/conta');
  const notices = button(anaPage, /^Avisos por e-mail/);
  await expect(notices).toHaveAttribute('aria-pressed', 'true');
  await notices.press('Space');
  await expect(notices).toHaveAttribute('aria-pressed', 'false');
  await expect(anaPage.getByRole('alert')).toHaveCount(0);
  await anaPage.reload();
  await expect(notices).toHaveAttribute('aria-pressed', 'false');

  await follow(anaPage, 'Excluir conta');
  await press(anaPage, 'Excluir minha conta');
  await expect(anaPage.getByText(`Excluir a conta de ${ana.email} para sempre?`)).toBeVisible();
  await press(anaPage, 'Sim, excluir');
  await title(anaPage, 'Sua conta foi excluída');
  await expect(link(officePage, /^Conta excluída Pequenos reparos Acordo cancelado/)).toBeVisible();
  await follow(anaPage, 'Ir para o início');
  await follow(anaPage, 'Já tenho conta');
  await signIn(anaPage, ana.email);
  await expect(anaPage.getByRole('alert')).toHaveText('E-mail ou senha incorretos.');
  await office.closeAll();
});

test('se borra una cuenta desde la página pública, aunque no haya terminado de registrarse', async ({ page, request }) => {
  const { email } = await createAccount(request);
  await page.goto('/excluir-conta');
  await expect(page.getByRole('heading', { name: 'O que apagamos' })).toBeVisible();
  await signIn(page, email);
  await press(page, 'Excluir minha conta');
  await press(page, 'Não');
  await press(page, 'Excluir minha conta');
  await press(page, 'Sim, excluir');
  await title(page, 'Sua conta foi excluída');
  await page.reload();
  await expect(button(page, 'Entrar')).toBeVisible();
});

test('una cuenta suspendida sale sola de la app y no puede volver a entrar', async ({ browser, request }) => {
  const ana = await createWorker(request, { p_full_name: 'Ana Souza', skills: ['som-e-iluminacao'] });
  const [page] = await openPages(browser, ana);
  suspend(ana.id);
  await follow(page, 'Acordos');
  await follow(page, 'Já tenho conta');
  await signIn(page, ana.email);
  await expect(page.getByRole('alert')).toHaveText(/^Esta conta foi suspensa por não seguir as regras de uso\./);
});
