import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

import { lastLink } from './correo';

const PASSWORD = 'uma-senha-boa';

test.use({ locale: 'pt-BR' });

const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }).click();
const title = (page: Page, name: string) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
const newEmail = () => `${crypto.randomUUID()}@exemplo.com`;

async function signUp(page: Page, email: string) {
  await page.goto('/criar-conta');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Nova senha', { exact: true }).fill(PASSWORD);
  await press(page, 'Criar conta');
  await title(page, 'Confirme seu e-mail');
}

async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await press(page, 'Entrar');
}

/** Deja una cuenta confirmada y la pantalla esperando que la persona diga que ya confirmó. */
async function createAccount(page: Page, request: APIRequestContext) {
  const email = newEmail();
  await signUp(page, email);
  await request.get(await lastLink(request, email), { maxRedirects: 0 });
  return email;
}

test('un profesional se registra, completa su perfil, lo edita y vuelve a entrar', async ({ page, request }) => {
  const email = newEmail();
  await signUp(page, email);
  await page.goto(await lastLink(request, email));

  await title(page, 'O que você quer fazer?');
  await press(page, /Quero trabalhar/);

  await title(page, 'Seus dados');
  await page.getByLabel('Nome e sobrenome').fill('Ana Beatriz Souza');
  await page.getByLabel('Data de nascimento').pressSequentially('31122020');
  await press(page, 'Continuar');
  await expect(page.getByRole('alert')).toHaveText('É preciso ter 18 anos ou mais.');
  await page.getByLabel('Data de nascimento').fill('');
  await page.getByLabel('Data de nascimento').pressSequentially('31121990');
  await press(page, 'Continuar');

  await title(page, 'O que você sabe fazer?');
  await press(page, /Obras e reparos/);
  await press(page, 'Pintura');
  await press(page, 'Continuar');
  await expect(page.getByRole('alert')).toHaveText('Escolha seu nível em: Pintura.');
  await press(page, /^Avançado/);

  // Al volver atrás no se pierde lo escrito.
  await page.goBack();
  await expect(page.getByLabel('Nome e sobrenome')).toHaveValue('Ana Beatriz Souza');
  await press(page, 'Continuar');
  await expect(page.getByRole('button', { name: 'Pintura', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'Continuar');

  await title(page, 'Onde você mora?');
  await page.getByLabel('Buscar região').fill('jardim inga');
  await press(page, /^Luziânia/);
  await press(page, '5 km');
  await expect(page.getByRole('status')).toContainText('Nenhuma região do Distrito Federal fica a essa distância.');
  await press(page, '30 km');
  await expect(page.getByRole('status')).toContainText('Você veria empregos em: Santa Maria');
  await press(page, 'Continuar');

  await title(page, 'Quando você pode trabalhar?');
  await press(page, 'Manhã, a semana toda');
  await press(page, 'Domingo, Manhã');
  await press(page, 'Concluir');

  await title(page, 'Ana Beatriz Souza');
  await expect(page.getByRole('link', { name: /Habilidades/ })).toContainText('PinturaAvançado');
  await expect(page.getByRole('link', { name: /Região/ })).toContainText('Luziânia (GO)até 30 km');
  await expect(page.getByRole('link', { name: /Horários/ })).toContainText('6 turnos por semana');

  await page.getByRole('link', { name: /Região/ }).click();
  await press(page, 'Trocar');
  await page.getByLabel('Buscar região').fill('Asa Sul');
  await press(page, /^Plano Piloto/);
  await press(page, 'Todo o DF');
  await press(page, 'Salvar');
  await expect(page.getByRole('link', { name: /Região/ })).toContainText('Plano PilotoTodo o DF');

  await press(page, 'Sair');
  await page.getByRole('link', { name: 'Já tenho conta' }).click();
  await signIn(page, email);
  await title(page, 'Ana Beatriz Souza');
  await expect(page.getByRole('link', { name: /Região/ })).toContainText('Plano PilotoTodo o DF');
});

test('una empresa completa su perfil y solo puede elegir zonas con empleos', async ({ page, request }) => {
  await createAccount(page, request);
  await press(page, 'Já confirmei');
  await title(page, 'O que você quer fazer?');
  await press(page, /Quero contratar/);

  await press(page, 'Uma empresa');
  await page.getByLabel('Nome e sobrenome').fill('Carlos Lima');
  await page.getByLabel('Data de nascimento').pressSequentially('01021980');
  await press(page, 'Continuar');
  await expect(page.getByRole('alert')).toHaveText('Digite o nome da empresa.');
  await page.getByLabel('Nome da empresa').fill('Buffet Ipê');
  await press(page, 'Continuar');

  await page.getByLabel('Buscar região').fill('luziania');
  await expect(page.getByRole('status')).toHaveText('Não encontramos essa região no Distrito Federal.');
  await page.getByLabel('Buscar região').fill('gama');
  await expect(page.getByRole('button', { name: /Novo Gama/ })).toHaveCount(0);
  await press(page, 'Gama');
  await press(page, 'Concluir');

  await title(page, 'Buffet Ipê');
  await expect(page.getByRole('link', { name: /Região/ })).toContainText('Gama');

  // Con la sesión abierta, la entrada y el registro llevan al perfil, también al recargar.
  for (const path of ['/', '/entrar', '/cadastro', '/perfil/habilidades']) {
    await page.goto(path);
    await title(page, 'Buffet Ipê');
  }
  await press(page, 'Sair');
  await page.goto('/perfil');
  await expect(page.getByRole('link', { name: 'Criar conta', exact: true })).toBeVisible();
});

test('se cambia la contraseña olvidada con el enlace del correo', async ({ page, request }) => {
  const email = await createAccount(page, request);
  await page.goto('/recuperar-senha');
  await page.getByLabel('E-mail').fill(email);
  await press(page, 'Enviar link');
  await expect(page.getByRole('status')).toContainText(`Se existe uma conta com ${email}`);

  await expect(async () => expect(await lastLink(request, email)).toContain('type=recovery')).toPass();
  await page.goto(await lastLink(request, email));
  await title(page, 'Nova senha');
  await page.getByLabel('Nova senha', { exact: true }).fill('outra-senha-boa');
  await press(page, 'Salvar nova senha');
  await title(page, 'O que você quer fazer?');

  await press(page, 'Sair');
  await page.goto('/entrar');
  await signIn(page, email);
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha incorretos.');
  await signIn(page, email, 'outra-senha-boa');
  await title(page, 'O que você quer fazer?');
});

test('un enlace abierto en otro dispositivo confirma el correo, y uno ya usado lo explica', async ({
  page,
  request,
  browser,
}) => {
  const email = newEmail();
  await signUp(page, email);
  await press(page, 'Já confirmei');
  await expect(page.getByRole('alert')).toHaveText('Falta confirmar seu e-mail: abra o link que enviamos.');

  const link = await lastLink(request, email);
  const otherDevice = await browser.newPage({ locale: 'pt-BR' });
  await otherDevice.goto(link);
  await expect(otherDevice.getByRole('status')).toHaveText('Seu e-mail foi confirmado. Entre com sua senha.');
  await otherDevice.goto(link);
  await expect(otherDevice.getByRole('alert')).toHaveText('Esse link venceu ou já foi usado.');
  await signIn(otherDevice, email);
  await title(otherDevice, 'O que você quer fazer?');
  await otherDevice.close();

  await press(page, 'Já confirmei');
  await title(page, 'O que você quer fazer?');
});

test('si no se puede cargar la cuenta, ofrece intentar de nuevo', async ({ page, request }) => {
  await createAccount(page, request);
  await page.route('**/rest/v1/**', (route) => route.abort());
  await press(page, 'Já confirmei');
  // La biblioteca de Supabase reintenta durante unos 7 segundos antes de rendirse.
  await expect(page.getByRole('heading', { name: 'Sem conexão' })).toBeVisible({ timeout: 20_000 });
  await page.unroute('**/rest/v1/**');
  await press(page, 'Tentar de novo');
  await title(page, 'O que você quer fazer?');
});
