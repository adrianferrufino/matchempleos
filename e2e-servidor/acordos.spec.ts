import { expect, test, type Browser, type Page } from '@playwright/test';

import { addDays } from '../src/lib/schedule';
import { createEmployer, createWorker, markInterest, nextWeek } from './api';
import { button, enter, follow, link, press, title } from './app';

// Cada prueba usa servicios distintos, también de los de `trabalhos.spec.ts`: corren a la vez en la misma base.

const openPages = (browser: Browser, ...accounts: { email: string }[]) =>
  Promise.all(
    accounts.map(async (account) => {
      const page = await browser.newPage({ locale: 'pt-BR' });
      await enter(page, account);
      return page;
    }),
  );

const write = async (page: Page, body: string) => {
  await page.getByLabel('Mensagem').fill(body);
  await press(page, 'Enviar');
};

test('dos cuentas cierran un acuerdo de principio a fin, y todo les llega al momento', async ({ browser, request }) => {
  const [office, ana] = await Promise.all([
    createEmployer(request, 'Reformas JK'),
    createWorker(request, { p_full_name: 'Ana Souza', skills: ['eletrica'] }),
  ]);
  await markInterest(ana, await office.publish('eletrica'));
  const [officePage, anaPage] = await openPages(browser, office, ana);

  await follow(officePage, /^Elétrica R\$ 180 por dia .* 1 pessoa interessada$/);
  await follow(officePage, /Ana Souza/);
  await press(officePage, 'Escolher');
  await title(officePage, 'Negociação com Ana Souza');

  await follow(anaPage, 'Avisos, 2 novos');
  await follow(anaPage, /^Reformas JK escolheu você para: Elétrica/);
  await title(anaPage, 'Negociação com Reformas JK');
  await write(anaPage, 'Já tem o material?');
  await expect(officePage.getByText('Já tem o material?')).toBeVisible();
  await write(officePage, 'Sim, está tudo comprado.');
  await expect(anaPage.getByText('Sim, está tudo comprado.')).toBeVisible();

  await follow(anaPage, /^Falta propor as condições/);
  await follow(anaPage, 'Propor condições');
  await anaPage.getByLabel('Valor por dia, em reais').fill('25000');
  await press(anaPage, 'Enviar proposta');
  await expect(anaPage.getByRole('alert').first()).toHaveText(/^Digite um telefone com DDD/);
  await anaPage.getByLabel('Seu telefone, com DDD').pressSequentially('61999998888');
  await press(anaPage, 'Enviar proposta');
  await title(anaPage, 'Negociação com Reformas JK');

  await follow(officePage, 'Ver e responder');
  await title(officePage, 'Condições');
  await expect(officePage.getByText('Publicado: R$ 180 por dia')).toBeVisible();
  await officePage.getByLabel('Seu telefone, com DDD').pressSequentially('6133334444');
  await officePage.getByLabel('Endereço do trabalho').fill('QI 9, casa 12');

  // Ana cambia el precio mientras la otra persona lo está leyendo: hay que mirarlo de nuevo antes de aceptar.
  await follow(anaPage, /^Falta a outra pessoa responder/);
  await follow(anaPage, 'Mudar minha proposta');
  await anaPage.getByLabel('Valor por dia, em reais').fill('22000');
  await press(anaPage, 'Enviar proposta');
  await expect(officePage.getByText(/^As condições acabaram de mudar/)).toBeVisible();
  await expect(button(officePage, 'Aceitar e fechar acordo')).toHaveCount(0);
  await press(officePage, 'Já conferi');
  await press(officePage, 'Aceitar e fechar acordo');

  await title(officePage, 'Acordo fechado');
  await expect(link(officePage, 'Ligar para (61) 99999-8888')).toHaveAttribute('href', 'tel:+5561999998888');

  await expect(anaPage.getByText(/^Reformas JK aceitou a proposta\. Acordo fechado!/)).toBeVisible();
  await follow(anaPage, /^Acordo fechado R\$ 220 por dia/);
  await title(anaPage, 'Acordo fechado');
  await expect(anaPage.getByRole('heading', { name: 'Carlos Lima' })).toBeVisible();
  await expect(anaPage.getByText('QI 9, casa 12')).toBeVisible();
  await expect(link(anaPage, 'Ligar para (61) 3333-4444')).toBeVisible();

  await officePage.goto('/trabalhos');
  await expect(officePage.getByText('Você não tem trabalhos abertos.')).toBeVisible();
  await press(officePage, 'Encerrados');
  await expect(link(officePage, /^Elétrica .* Acordo fechado com Ana Souza$/)).toBeVisible();
});

test('si el profesional termina la negociación, se puede elegir a otra persona', async ({ browser, request }) => {
  const [office, ana, leo] = await Promise.all([
    createEmployer(request, 'Condomínio Ipê'),
    createWorker(request, { p_full_name: 'Ana Souza', skills: ['hidraulica'] }),
    createWorker(request, { p_full_name: 'Leo Mendes', skills: ['hidraulica'] }),
  ]);
  const jobId = await office.publish('hidraulica');
  await Promise.all([ana, leo].map((worker) => markInterest(worker, jobId)));
  await office.choose(jobId, ana);
  const [officePage, anaPage] = await openPages(browser, office, ana);

  await follow(officePage, 'Acordos');
  await follow(officePage, /^Ana Souza Hidráulica Falta propor as condições/);
  await follow(officePage, /^Falta propor as condições/);
  // Todavía está a tiempo de responder.
  await expect(officePage.getByText(/^Estas são as condições publicadas.* Ana Souza tem até/)).toBeVisible();
  await expect(button(officePage, 'Encerrar negociação')).toHaveCount(0);

  await follow(anaPage, 'Acordos');
  await follow(anaPage, /^Condomínio Ipê Hidráulica/);
  await follow(anaPage, /^Falta propor as condições/);
  await press(anaPage, 'Encerrar negociação');
  await press(anaPage, 'Sim, encerrar');
  await expect(anaPage.getByText('Esta negociação terminou sem acordo.')).toBeVisible();

  await expect(officePage.getByText('Esta negociação terminou sem acordo.')).toBeVisible();
  await follow(officePage, 'Escolher outra pessoa');
  await title(officePage, 'Hidráulica');
  await expect(link(officePage, /Leo Mendes/)).toBeVisible();
  await expect(link(officePage, /Ana Souza/)).toHaveCount(0);
  await follow(officePage, /Leo Mendes/);
  await press(officePage, 'Escolher');
  await title(officePage, 'Negociação com Leo Mendes');
  await office.closeAll();
});

// Va directo al servidor, para que las dos cosas lleguen en el mismo instante.
test('si una persona acepta justo cuando la otra cambia la propuesta, vale una sola de las dos cosas', async ({
  request,
}) => {
  // Son varios trabajos: empiezan después que los de las otras pruebas para no sacarlos de la primera página.
  const day = addDays(nextWeek, 30);
  const dates = { p_starts_on: day, p_ends_on: day };
  const [office, ana] = await Promise.all([
    createEmployer(request, 'Oficina Norte'),
    createWorker(request, { p_full_name: 'Ana Souza', skills: ['gesso-e-drywall'] }),
  ]);
  const race = async () => {
    const jobId = await office.publish('gesso-e-drywall', dates);
    await markInterest(ana, jobId);
    const dealId = await office.choose(jobId, ana);
    const propose = async (cents: number) => {
      const id = crypto.randomUUID();
      const { error } = await ana.client.rpc('propose', {
        p_id: id,
        p_negotiation_id: dealId,
        ...dates,
        p_weekdays: [1, 2, 3, 4, 5, 6, 7],
        p_starts_at: '08:00',
        p_ends_at: '17:00',
        p_pay_unit: 'day',
        p_pay_cents: cents,
        p_phone: '61999998888',
      });
      return { id, code: error?.code };
    };
    const first = await propose(20000);
    const [accepted, second] = await Promise.all([
      office.client.rpc('accept_proposal', {
        p_proposal_id: first.id,
        p_phone: '6133334444',
        p_address: 'QI 9, casa 12',
      }),
      propose(30000),
    ]);
    const { data: deal } = await office.client.from('deals').select().eq('id', dealId).single().throwOnError();
    const result = [accepted.error?.code, second.code, deal.status, deal.proposal_id];
    expect([
      [undefined, 'P0002', 'agreed', first.id],
      ['P0002', undefined, 'open', second.id],
    ]).toContainEqual(result);
  };
  await Promise.all(Array.from({ length: 8 }, race));
  await office.closeAll();
});
