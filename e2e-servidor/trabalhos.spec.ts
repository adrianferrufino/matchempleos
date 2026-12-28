import { expect, test, type Page } from '@playwright/test';

import { createEmployer, createWorker, nextWeek } from './api';
import { button, enter, follow, link, press, title } from './app';

test.use({ locale: 'pt-BR' });

// Cada prueba usa servicios distintos: corren a la vez en la misma base.

const dayLabel = (day: string) =>
  new Date(day).toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 2, name });

test('publicar avisa al momento solo a quien combina, y su interés llega a quien publicó', async ({
  browser,
  request,
}) => {
  const [buffet, ana, rita] = await Promise.all([
    createEmployer(request, 'Buffet Ipê'),
    createWorker(request, { p_full_name: 'Ana Souza', p_about: 'Faço bolos.', skills: ['confeitaria'] }),
    createWorker(request, { p_full_name: 'Rita Alves', skills: ['preparo-de-cafes'] }),
  ]);
  const [employerPage, anaPage, ritaPage] = await Promise.all(
    [buffet, ana, rita].map(async (account) => {
      const page = await browser.newPage({ locale: 'pt-BR' });
      await enter(page, account);
      return page;
    }),
  );
  await expect(anaPage.getByText(/^Nenhum trabalho novo combina/)).toBeVisible();

  await follow(employerPage, /^Publicar trabalho/);
  await title(employerPage, 'De que serviço você precisa?');
  await press(employerPage, 'Eventos e gastronomia');
  await press(employerPage, 'Confeitaria');
  await press(employerPage, 'Continuar');
  await expect(employerPage.getByRole('alert')).toHaveText('Escolha o nível em: Confeitaria.');
  await press(employerPage, /^Avançado/);
  await press(employerPage, 'Continuar');

  await title(employerPage, 'Onde e quando?');
  await expect(employerPage.getByText('Guará')).toBeVisible();
  if (!(await button(employerPage, dayLabel(nextWeek)).count())) await press(employerPage, 'Próximo mês');
  await press(employerPage, dayLabel(nextWeek));
  await employerPage.getByLabel('Começa às').pressSequentially('1800');
  await employerPage.getByLabel('Termina às').pressSequentially('0130');
  await expect(employerPage.getByRole('status')).toContainText('7,5 h por dia. Termina no dia seguinte');
  await press(employerPage, 'Continuar');

  await title(employerPage, 'Quanto você paga?');
  await press(employerPage, 'Por hora');
  await employerPage.getByLabel('Valor por hora, em reais').pressSequentially('500');
  await expect(employerPage.getByText(/^Dá cerca de R\$\s5 por hora. O salário mínimo por hora é R\$/)).toBeVisible();
  await employerPage.getByLabel('Valor por hora, em reais').fill('');
  await employerPage.getByLabel('Valor por hora, em reais').pressSequentially('3000');
  await expect(employerPage.getByText('Cerca de R$ 225 no total')).toBeVisible();
  await expect(employerPage.getByText(/^Dá cerca de/)).toHaveCount(0);
  await press(employerPage, 'Continuar');

  await title(employerPage, 'Confira antes de publicar');
  await press(employerPage, 'Publicar');
  await title(employerPage, 'Confeitaria');
  await expect(employerPage.getByText(/^Avisamos \d+ profissiona/)).toBeVisible();

  // Nadie recargó la página.
  await expect(heading(anaPage, 'Confeitaria')).toBeVisible();
  await expect(anaPage.getByText('Pedem: Avançado · Você: Intermediário')).toBeVisible();
  await expect(link(anaPage, 'Avisos, 1 novo')).toBeVisible();
  await press(ritaPage, 'Todos');
  await expect(link(ritaPage, /^Confeitaria R\$ 30 por hora .* Falta no seu perfil$/).first()).toBeVisible();
  await expect(link(ritaPage, 'Avisos')).toBeVisible();

  await press(anaPage, 'Tenho interesse');
  await expect(link(employerPage, /Ana Souza/)).toContainText('Pedem: Avançado · Tem: Intermediário');
  await follow(employerPage, /Ana Souza/);
  await title(employerPage, 'Ana Souza');
  await expect(employerPage.getByText('Faço bolos.')).toBeVisible();
  await expect(employerPage.getByText('21 turnos por semana')).toBeVisible();
  await press(employerPage, 'Voltar');
  await press(employerPage, 'Voltar');
  await follow(employerPage, 'Avisos, 1 novo');
  await follow(employerPage, /^Ana Souza tem interesse em: Confeitaria/);

  // Al encerrar, sus avisos se reemplazan por uno solo para quien se interesó.
  await press(employerPage, 'Encerrar');
  await press(employerPage, 'Sim, encerrar');
  await expect(employerPage.getByText('Encerrado', { exact: true })).toBeVisible();
  await press(employerPage, 'Voltar');
  await expect(employerPage.getByText('Nenhum aviso por enquanto.')).toBeVisible();
  await follow(employerPage, 'Trabalhos');
  await expect(employerPage.getByText('Você não tem trabalhos abertos.')).toBeVisible();

  await expect(link(anaPage, 'Avisos, 1 novo')).toBeVisible();
  await follow(anaPage, 'Avisos, 1 novo');
  await expect(link(anaPage, /^Foi encerrado um trabalho .* Confeitaria/)).toBeVisible();
  await follow(anaPage, 'Perfil');
  await expect(link(anaPage, 'Avisos')).toBeVisible();
});

test('las tarjetas se deslizan, la última respuesta se deshace y cada una queda en su lista', async ({
  page,
  request,
}) => {
  const [bar, ana] = await Promise.all([
    createEmployer(request, 'Bar do Lago'),
    createWorker(request, { p_full_name: 'Ana Souza', skills: ['churrasco', 'caixa'] }),
  ]);
  // La primera combina más porque no pide nada de más.
  await bar.publish('churrasco');
  await bar.publish('caixa', {
    p_skills: [
      { skill_id: 'caixa', level: 'basic', required: true },
      { skill_id: 'cozinha', level: 'basic', required: false },
    ],
  });
  await enter(page, ana);

  const swipe = async (distance: number) => {
    const box = await heading(page, 'Churrasco').boundingBox();
    if (!box) throw new Error('No se ve la tarjeta');
    await page.mouse.move(box.x + 20, box.y + 10);
    await page.mouse.down();
    await page.mouse.move(box.x + 20 + distance / 2, box.y + 10, { steps: 4 });
    await page.mouse.move(box.x + 20 + distance, box.y + 10, { steps: 4 });
    await page.waitForTimeout(100); // Se suelta quieta, para que cuente la distancia y no la velocidad.
    await page.mouse.up();
  };
  await expect(heading(page, 'Churrasco')).toBeVisible();
  await swipe(60);
  await expect(page.getByText('Desfazer')).toHaveCount(0);
  await swipe(200);
  await expect(page.getByText('Interesse enviado: Churrasco.')).toBeVisible();
  await expect(heading(page, 'Caixa')).toBeVisible();
  await press(page, 'Desfazer');
  await swipe(-200);
  await expect(page.getByText('Descartado: Churrasco.')).toBeVisible();

  await follow(page, 'Ver detalhes');
  await title(page, 'Caixa');
  await expect(page.getByText('Fazemos festas no Distrito Federal.')).toBeVisible();
  await press(page, 'Tenho interesse');
  await expect(page.getByText('Você marcou interesse. Quem publicou já pode ver seu perfil.')).toBeVisible();
  await press(page, 'Voltar');
  await expect(page.getByText(/^Nenhum trabalho novo combina/)).toBeVisible();

  await press(page, 'Interesses');
  await expect(link(page, /Churrasco/)).toHaveCount(0);
  await follow(page, /^Caixa/);
  await press(page, 'Retirar interesse');
  await press(page, 'Voltar');
  await expect(page.getByText('Você ainda não marcou interesse em nenhum trabalho.')).toBeVisible();
  await bar.closeAll();
});

test('un profesional completa desde el trabajo lo que le falta y marca interés', async ({ page, request }) => {
  const [garden, leo] = await Promise.all([
    createEmployer(request, 'Jardins do Cerrado'),
    createWorker(request, {
      p_full_name: 'Leo Mendes',
      p_max_distance_km: 5,
      p_availability: [],
      skills: ['serralheria'],
    }),
  ]);
  await garden.publish('jardinagem', { p_zone_id: 'planaltina' });
  await enter(page, leo);
  await press(page, 'Todos');
  await link(page, /^Jardinagem .* Falta no seu perfil$/)
    .first()
    .click();
  await title(page, 'Jardinagem');
  await expect(button(page, 'Tenho interesse')).toHaveCount(0);

  await follow(page, /^Falta Jardinagem/);
  await press(page, 'Jardinagem');
  const level = page.getByRole('group', { name: 'Nível em Jardinagem' });
  await level.getByRole('button', { name: /^Básico/ }).click();
  await press(page, 'Salvar');

  await follow(page, /^Falta Horários/);
  await press(page, 'Manhã, a semana toda');
  await press(page, 'Tarde, a semana toda');
  await press(page, 'Salvar');

  await follow(page, /^Falta Planaltina/);
  await press(page, 'Todo o DF');
  await press(page, 'Salvar');

  await press(page, 'Tenho interesse');
  await expect(page.getByText('Você marcou interesse. Quem publicou já pode ver seu perfil.')).toBeVisible();
  await garden.closeAll();
});

test('publicar parecido copia las condiciones, y al recargar se empieza de nuevo', async ({ page, request }) => {
  const movers = await createEmployer(request, 'Mudanças JK');
  await movers.publish('montagem-de-moveis');
  await enter(page, movers);
  await follow(page, /^Montagem de móveis R\$ 180 por dia/);
  await follow(page, 'Publicar parecido');
  await expect(button(page, 'Montagem de móveis')).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'Continuar');
  await expect(page.getByLabel('Começa às')).toHaveValue('08:00');
  await press(page, 'Continuar');
  await expect(page.getByRole('alert')).toHaveText('Escolha o dia no calendário.');

  // Todavía se puede volver a corregir lo anterior sin perder nada.
  await press(page, 'Voltar');
  await expect(button(page, 'Montagem de móveis')).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/publicar/revisao');
  await title(page, 'De que serviço você precisa?');
  await expect(page.getByText('Passo 1 de 4')).toBeVisible();
  await movers.closeAll();
});
