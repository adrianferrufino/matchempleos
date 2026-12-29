# Match Empleos

App para web, Android y iOS que conecta a quien busca trabajos de pocos días con quien necesita contratar. El nombre es provisional. El plan completo está en [PLAN.md](PLAN.md).

**Estado: Fase 4 (confianza), terminada.** Un contratante publica un empleo y la app avisa al momento solo a los profesionales compatibles. Ellos deslizan las tarjetas, y quien publicó elige a uno de los interesados. Los dos conversan, se proponen fechas, horario y pago, y cierran un acuerdo: recién ahí ven el teléfono y la dirección. Al terminar el trabajo se califican, y cada perfil muestra las estrellas, los trabajos hechos y los acuerdos cancelados. Está en portugués y español. Se puede pedir que revisen un empleo que no combina, denunciar, bloquear a alguien y borrar la cuenta, también desde la web. Para que los avisos lleguen con la app cerrada hay que [conectarlos](#avisos-con-la-app-cerrada).

## Abrir la app

Necesitas [Node.js](https://nodejs.org) 22.13 o posterior. En la terminal de VS Code:

```bash
npm install
```

```bash
npm run web
```

Se abre en http://localhost:8081.

Al instalar, npm avisa de vulnerabilidades: están en herramientas de prueba y compilación, no en la app publicada. No uses `npm audit fix --force`, porque bajaría Expo a una versión antigua y rompería el proyecto.

### En el teléfono

- **Android:** instala [Expo Go](https://play.google.com/store/apps/details?id=host.exp.exponent), ejecuta `npm start` y escanea el código QR desde Expo Go. El teléfono y la computadora deben estar en la misma red wifi.
- **iPhone:** Expo Go [exige la suscripción de pago de Apple Developer](https://docs.expo.dev/get-started/set-up-your-environment/). Mientras no la tengas, ejecuta `npm run web` y abre en Safari `http://IP-DE-TU-COMPUTADORA:8081`, en la misma red wifi.

En los dos casos, el enlace del correo confirma tu cuenta pero no vuelve a la app, porque Supabase no acepta direcciones IP. Regresa tú y toca "Já confirmei". La contraseña olvidada se recupera desde la web en tu computadora.

## Conectar el servidor

Sin servidor la app abre, pero no se pueden crear cuentas. Hay dos formas de tenerlo.

### En tu computadora, para probar

Sirve para la web en esa misma computadora, no para el teléfono. Necesitas [Docker Desktop](https://www.docker.com/products/docker-desktop/) abierto.

1. Enciende Supabase. La primera vez descarga varias imágenes.

   ```bash
   npx supabase start
   ```

2. Copia `.env.example` como `.env.local`. La URL es `http://127.0.0.1:54321` y la clave es la que empieza por `sb_publishable_`.
3. Reinicia `npm run web`. Los correos no salen a internet: se leen en http://localhost:54324.

### En internet

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard) con la región **South America (São Paulo)**. La región no se puede cambiar después.
2. Aplica las migraciones. `--remote` es necesario: sin él, el comando apunta a la base local.

   ```bash
   npx supabase login
   ```

   ```bash
   npx supabase link
   ```

   ```bash
   npx supabase db push --remote
   ```

3. En el panel, abre [URL Configuration](https://supabase.com/dashboard/project/_/auth/url-configuration). Pon `http://localhost:8081` en **Site URL** y agrega estas **Redirect URLs**: `http://localhost:*/**`, `exp://**` y `matchempleos://**`.
4. En [Realtime Settings](https://supabase.com/dashboard/project/_/realtime/settings), apaga **Allow public access to channels**. La app solo usa canales privados.
5. Copia `.env.example` como `.env.local` y pega la URL y la clave publicable, que están en el botón **Connect** del panel. La clave secreta y la contraseña de la base no van en la app. Ahí también va el correo de soporte que verán las personas.
6. Reinicia `npm run web`. Si la conexión falla, lo dice al pie de la pantalla de inicio.

El correo incluido en Supabase es solo para probar: [2 mensajes por hora y solo a miembros de tu organización](https://supabase.com/docs/guides/auth/auth-smtp). Para crear más cuentas de prueba, apaga **Confirm email** en [Auth Providers](https://supabase.com/dashboard/project/_/auth/providers) y vuelve a encenderlo antes de la beta.

### Al traer una versión nueva

Ejecuta `npm install` y aplica los cambios de la base: `npx supabase migration up` si está en tu computadora, o `npx supabase db push --remote` si está en internet.

## Avisos con la app cerrada

Necesitan el servidor en internet. Sin conectarlos, los avisos se ven igual, pero solo dentro de la app. Ninguno lleva nombres ni mensajes.

### En el teléfono

Expo Go no los recibe: hay que instalar la app. En Android es gratis. En iPhone hace falta [la suscripción de Apple Developer](https://docs.expo.dev/push-notifications/push-notifications-setup/).

1. Crea una cuenta en [Expo](https://expo.dev/signup) y enlaza el proyecto. Su código queda escrito en `app.json`.

   ```bash
   npx eas-cli@latest init
   ```

2. En [Firebase](https://console.firebase.google.com) crea un proyecto y agrégale una app de Android con un identificador tuyo, como `com.tudominio.matchempleos`. Descarga su `google-services.json`, ponlo junto a `app.json` y agrega ahí, dentro de `expo`:

   ```json
   "android": {
     "package": "com.tudominio.matchempleos",
     "googleServicesFile": "./google-services.json"
   }
   ```

3. En Firebase, **Settings → Service accounts → Generate new private key** descarga una clave secreta. No la guardes en esta carpeta. Súbela en la página de tu proyecto en Expo, en **Project settings → Credentials → Android → FCM V1 service account key**.
4. Copia en Expo los datos de `.env.local` y crea la app. Al terminar muestra un código QR: escanéalo con el teléfono para instalarla.

   ```bash
   npx eas-cli@latest env:push preview
   ```

   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```

5. Entra en tu cuenta y toca **Avisos → Ativar avisos**.

En iPhone no hace falta Firebase. Registra el teléfono con `npx eas-cli@latest device:create`, haz el paso 4 con `--platform ios` y responde que sí cuando pregunte por las notificaciones.

### Por correo

Le llegan a quien no activó los del teléfono: como mucho uno por hora, y solo de lo que no leyó en 10 minutos.

1. Crea una cuenta en [Resend](https://resend.com), [verifica tu dominio](https://resend.com/docs/dashboard/domains/introduction) y crea una clave en [API Keys](https://resend.com/api-keys).
2. Guarda estos datos en el [SQL Editor](https://supabase.com/dashboard/project/_/sql). Quedan [cifrados en tu proyecto](https://supabase.com/docs/guides/database/vault), así que no los escribas en ningún archivo.

   ```sql
   select vault.create_secret('CLAVE_DE_RESEND', 'resend_api_key');
   select vault.create_secret('Match Empleos <avisos@TU-DOMINIO>', 'email_sender');
   select vault.create_secret('https://DIRECCION-DE-LA-WEB', 'app_url');
   select vault.create_secret('CORREO-DE-SOPORTE', 'support_email');
   ```

`app_url` es donde esté publicada la web, y sin ella no sale ningún aviso. A `support_email` le llega un correo por cada denuncia. Para cambiar uno:

```sql
select vault.update_secret((select id from vault.secrets where name = 'app_url'), 'VALOR-NUEVO');
```

Si algo no llega, aquí están las respuestas de Expo y de Resend de las últimas 6 horas:

```sql
select created, status_code, error_msg, content from net._http_response order by created desc limit 20;
```

## Atender denuncias

Todavía no hay una pantalla para esto: se hace en el [SQL Editor](https://supabase.com/dashboard/project/_/sql) de tu proyecto. Las que faltan atender:

```sql
select * from private.reports where resolved_at is null order by created_at;
```

`subject_id` es la persona denunciada, `target_id` es lo que se denunció y `evidence` es una copia de lo que decía. Según el caso, cambia el identificador y ejecuta:

| Para | Comando |
|---|---|
| Suspender una cuenta. Termina todo lo que tiene en curso | `select private.suspend('SUBJECT_ID');` |
| Quitar la suspensión | `update auth.users set banned_until = null where id = 'SUBJECT_ID';` |
| Borrar el texto de un empleo | `update public.jobs set details = '' where id = 'TARGET_ID';` |
| Borrar la descripción de un profesional | `update public.worker_profiles set about = '' where user_id = 'TARGET_ID';` |
| Borrar una calificación | `delete from public.ratings where id = 'TARGET_ID';` |
| Dar la denuncia por atendida. Se borra sola a los 6 meses | `update private.reports set resolved_at = now() where id = 'ID';` |
| Prohibir otra palabra, en minúsculas, sin tildes y en singular | `insert into private.blocked_words values ('PALABRA');` |

Los registros de acceso están en `private.access_logs` y se borran solos a los 6 meses. La ley pide [una orden judicial para entregarlos](https://www2.camara.leg.br/legin/fed/lei/2014/lei-12965-23-abril-2014-778630-normaatualizada-pl.html) (Marco Civil, art. 15).

## Pruebas

GitHub las ejecuta todas con cada cambio que llega a `main`.

| Comando | Qué comprueba |
|---|---|
| `npm run typecheck` | Tipos, y que ningún idioma tenga textos sin traducir |
| `npm run lint` | Errores comunes de código |
| `npm test` | Lógica y pantallas |
| `npm run test:web` | La versión web en un navegador, sin servidor. La primera vez: `npx playwright install chromium` |
| `npm run test:server` | Cuentas, perfiles, empleos, revisiones, avisos, negociación, calificaciones y denuncias de principio a fin. Necesita `npx supabase start` |
| `npm run test:db` | Datos y permisos de la base. Necesita `npx supabase start` |

## Dónde está cada cosa

| Carpeta | Contenido |
|---|---|
| `src/app` | Pantallas: cada archivo es una ruta |
| `src/components` | Piezas de las pantallas. Las reglas de diseño están en [DISENO.md](DISENO.md) |
| `src/i18n` | Textos en portugués (`pt.ts`) y español (`es.ts`), y las reglas y la privacidad (`legal.ts`) |
| `src/lib` | Cuentas, perfiles, empleos, negociación, calificaciones, denuncias, avisos al teléfono, fechas, pagos y conexión con Supabase |
| `src/testing` | Servidor y datos de mentira para `npm test` |
| `supabase/migrations` | Cambios de la base, en orden |
| `supabase/tests` | Pruebas de la base |
| `e2e`, `e2e-servidor` | Pruebas en navegador, sin y con servidor |

**Regla de la base:** todo nace cerrado. Cada tabla nueva necesita reglas por fila (RLS) y un `grant` explícito, o la app no podrá leerla. Después de cambiar la base, actualiza sus tipos:

```bash
npm run types
```

**Una vez al año:** agrega con una migración el nuevo salario mínimo por hora a la tabla `minimum_wages`. Está cargado hasta 2027.
