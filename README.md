# Match Empleos

App para web, Android y iOS que conecta a quien busca trabajos de pocos días con quien necesita contratar. El nombre es provisional. El plan completo está en [PLAN.md](PLAN.md).

**Estado: Fase 0 (base).** La app abre en portugués o español y comprueba si el servidor responde. Todavía no hay registro ni empleos.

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

## Conectar el servidor

Es opcional en la Fase 0: sin él, la app muestra "Servidor ainda não configurado".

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

3. Copia `.env.example` como `.env.local` y pega la URL y la clave publicable, que están en el botón **Connect** del panel. La clave secreta y la contraseña de la base no van en la app.
4. Reinicia `npm run web`. Debe decir "Servidor conectado".

## Pruebas

GitHub las ejecuta todas con cada cambio que llega a `main`.

| Comando | Qué comprueba |
|---|---|
| `npm run typecheck` | Tipos, y que ningún idioma tenga textos sin traducir |
| `npm run lint` | Errores comunes de código |
| `npm test` | Lógica y pantallas |
| `npm run test:web` | La versión web final en un navegador. La primera vez: `npx playwright install chromium` |
| `npm run test:db` | Permisos de la base. Necesita Docker y `npx supabase start` |

## Dónde está cada cosa

| Carpeta | Contenido |
|---|---|
| `src/app` | Pantallas: cada archivo es una ruta |
| `src/i18n` | Textos en portugués (`pt.ts`) y español (`es.ts`) |
| `src/lib` | Conexión con Supabase |
| `supabase/migrations` | Cambios de la base, en orden |
| `supabase/tests` | Pruebas de permisos |
| `e2e` | Pruebas en navegador |

**Regla de la base:** todo nace cerrado. Cada tabla nueva necesita reglas por fila (RLS) y un `grant` explícito, o la app no podrá leerla.
