import { expect, test } from '@playwright/test';

import { createEmployer, createWorker, markInterest } from './api';
import { button, follow, link, openPages, press, title } from './app';
import { startJob } from './base';

// Cada prueba usa servicios que ninguna otra usa, tampoco en los demás archivos: corren a la vez en la misma base.

test('cuando termina el trabajo se califican, y cada opinión se ve recién cuando están las dos', async ({
  browser,
  request,
}) => {
  const [office, ana] = await Promise.all([
    createEmployer(request, 'Móveis Asa Norte'),
    createWorker(request, { p_full_name: 'Ana Souza', skills: ['marcenaria'] }),
  ]);
  const jobId = await office.publish('marcenaria');
  await markInterest(ana, jobId);
  startJob(await office.agree(jobId, ana));
  const [officePage, anaPage] = await openPages(browser, office, ana);

  await follow(officePage, 'Acordos');
  await follow(officePage, /^Ana Souza Marcenaria Acordo fechado/);
  await follow(officePage, /^Acordo fechado/);
  await press(officePage, 'O trabalho já terminou');
  await press(officePage, 'Sim, terminou');
  await title(officePage, 'Trabalho feito');
  await follow(officePage, 'Avaliar Ana Souza');
  await title(officePage, 'Como foi com Ana Souza?');
  await press(officePage, '5 estrelas: Ótimo');
  await officePage.getByLabel('Comentário (opcional)').fill('Caprichosa e pontual.');
  await press(officePage, 'Enviar avaliação');
  await title(officePage, 'Negociação com Ana Souza');
  await expect(officePage.getByText('Caprichosa e pontual.')).toBeVisible();
  await expect(officePage.getByText(/^Só você vê\. Aparece quando Ana Souza avaliar/)).toBeVisible();
  await expect(link(officePage, 'Avaliar Ana Souza')).toHaveCount(0);

  await follow(anaPage, /^Avisos/);
  await expect(link(anaPage, /^Terminou o trabalho com Móveis Asa Norte: Marcenaria/)).toBeVisible();
  await follow(anaPage, /^Móveis Asa Norte avaliou você: Marcenaria/);
  await expect(anaPage.getByText('Móveis Asa Norte avisou que o trabalho terminou.')).toBeVisible();
  await expect(anaPage.getByText('Caprichosa e pontual.')).toHaveCount(0);
  await follow(anaPage, 'Avaliar Móveis Asa Norte');
  await press(anaPage, '4 estrelas: Bom');
  await press(anaPage, 'Enviar avaliação');
  await expect(anaPage.getByText('Caprichosa e pontual.')).toBeVisible();
  await expect(officePage.getByRole('img', { name: '4 de 5' })).toBeVisible();

  await anaPage.goto('/perfil');
  await follow(anaPage, 'Avaliações 5,0 de 5 1 avaliação · 1 trabalho');
  await title(anaPage, 'Avaliações');
  await expect(anaPage.getByText('Caprichosa e pontual.')).toBeVisible();
  await expect(anaPage.getByText('Móveis Asa Norte')).toHaveCount(0);
});

test('si el profesional cancela, el empleo se vuelve a abrir y quien contrata lo puede calificar', async ({
  browser,
  request,
}) => {
  const [office, ana, leo] = await Promise.all([
    createEmployer(request, 'Obras do Lago'),
    createWorker(request, { p_full_name: 'Ana Souza', skills: ['alvenaria'] }),
    createWorker(request, { p_full_name: 'Leo Mendes', skills: ['alvenaria'] }),
  ]);
  const jobId = await office.publish('alvenaria');
  await Promise.all([ana, leo].map((worker) => markInterest(worker, jobId)));
  await office.agree(jobId, ana);
  const [officePage, anaPage] = await openPages(browser, office, ana);

  await follow(officePage, 'Acordos');
  await follow(officePage, /^Ana Souza Alvenaria Acordo fechado/);
  await follow(anaPage, 'Acordos');
  await follow(anaPage, /^Obras do Lago Alvenaria/);
  await follow(anaPage, /^Acordo fechado/);
  await press(anaPage, 'Cancelar acordo');
  await expect(anaPage.getByText(/^Cancelar o acordo com Obras do Lago\? O cancelamento aparece no seu perfil/)).toBeVisible();
  await press(anaPage, 'Sim, cancelar');
  await title(anaPage, 'Acordo cancelado');
  await expect(anaPage.getByRole('heading', { name: 'Carlos Lima' })).toHaveCount(0); // Ya no se ven los contactos.
  await expect(link(anaPage, /^Avaliar/)).toHaveCount(0); // Quien cancela no califica.

  await expect(officePage.getByText(/^Ana Souza cancelou o acordo\./)).toBeVisible();
  await expect(officePage.getByLabel('Mensagem')).toHaveCount(0);
  await follow(officePage, 'Avaliar Ana Souza');
  await press(officePage, '2 estrelas: Ruim');
  await press(officePage, 'Enviar avaliação');
  await expect(officePage.getByRole('img', { name: '2 de 5' })).toBeVisible();
  await follow(officePage, 'Escolher outra pessoa');
  await expect(link(officePage, /Leo Mendes Ainda sem avaliações/)).toBeVisible();
  await expect(link(officePage, /Ana Souza/)).toHaveCount(0);
  await expect(button(officePage, 'Encerrar')).toBeVisible();

  await anaPage.goto('/perfil');
  await expect(link(anaPage, 'Avaliações 2,0 de 5 1 avaliação · 1 cancelamento')).toBeVisible();
  await office.closeAll();
});
