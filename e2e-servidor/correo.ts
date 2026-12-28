import { expect, type APIRequestContext } from '@playwright/test';

/** Lee el último enlace enviado a una dirección. En las pruebas, los correos no salen: quedan en Mailpit. */
export async function lastLink(request: APIRequestContext, email: string) {
  let link = '';
  await expect(async () => {
    const found = await request.get('http://localhost:54324/api/v1/search', { params: { query: `to:${email}` } });
    const [message] = (await found.json()).messages;
    const { HTML } = await (await request.get(`http://localhost:54324/api/v1/message/${message.ID}`)).json();
    link = HTML.match(/href="([^"]+)"/)[1].replaceAll('&amp;', '&');
  }).toPass();
  return link;
}
