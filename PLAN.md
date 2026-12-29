# Plan: app de trabajos esporádicos en Brasil

Versión 1, 28 de diciembre de 2026, actualizada el 29. Los datos con enlace se verificaron esos días. Leyes, precios y reglas de las tiendas cambian: conviene revisarlos antes de lanzar. Esto no es asesoría legal.

## 1. Qué construimos

Una app para web, Android y iOS que conecta a quien busca trabajo con quien necesita contratar. El foco son trabajos de una semana o menos, pero admite más largos.

| Tema | Decisión |
|---|---|
| País | Brasil. App en portugués, con español como segundo idioma para que puedas revisarla. Moneda: real (BRL). |
| Zona inicial | Brasília. Los empleos son solo en el Distrito Federal; un profesional puede vivir también en 12 municipios vecinos de Goiás. |
| Rubros iniciales | Limpieza, eventos y gastronomía, obras y reparaciones. |
| Roles | Cada cuenta es de profesional o de contratante, y no cambia. |
| Diseño | Bento y vidrio, con las reglas de [DISENO.md](DISENO.md). |
| Match | El sistema avisa a ambos cuando hay compatibilidad. El perfil del empleado se comparte solo cuando da "Me interesa". |
| Dinero | La v1 registra la tarifa acordada. El pago ocurre fuera de la app. |
| Rating | Solo entre personas que cerraron un acuerdo. |

En la app en portugués propongo usar "Profissional" y "Contratante". "Empregado" tiene un significado legal en la [CLT, art. 3](https://www2.camara.leg.br/legin/fed/declei/1940-1949/decreto-lei-5452-1-maio-1943-415500-normaatualizada-pe.html) que no nos conviene sugerir.

## 2. Cómo funciona

1. El empleador publica un empleo: habilidades, nivel, zona, fechas, horario y tarifa.
2. El empleado completa su perfil: habilidades con nivel, zona, radio y disponibilidad.
3. El sistema calcula la compatibilidad y avisa a ambos.
4. El empleado desliza "Me interesa" y entra en la lista de pretendientes.
5. El empleador elige a uno. Ambos reciben un aviso y se abre el chat "Negociación".
6. Uno propone fechas, horario y tarifa. El otro acepta o contrapropone.
7. Cuando ambos aceptan la misma versión, el acuerdo queda bloqueado.
8. Al terminar el trabajo, cada uno califica al otro.

**Reglas que propongo** (valores iniciales, se ajustan con datos reales):

- **Compatibilidad.** Primero filtra: habilidades obligatorias, distancia y disponibilidad. Tener un nivel menos que el pedido alcanza para pasar, pero vale la mitad. Después puntúa de 0 a 100: 70 por habilidades, donde las obligatorias pesan el doble que las deseables, y 30 por cercanía, que llega a 0 a los 50 km. El rating se muestra, pero no suma puntos, para no castigar a quien empieza.
- **Cambios.** Un empleo publicado no se edita, porque alguien ya pudo interesarse por esas condiciones. Se cierra y se publica uno parecido, que copia todo menos las fechas.
- **Negociación.** Una a la vez por empleo. El elegido tiene 24 horas para responder o, si el empleo empieza antes de 48, la mitad del tiempo que falta. Si no responde o no hay acuerdo, el empleador puede elegir a otro pretendiente. El empleado puede terminarla cuando quiera.
- **Tarifa.** Por hora, por día o por mes, más el monto. Cualquier cambio crea una versión nueva que la otra parte debe aceptar.
- **Privacidad.** El empleador ve un perfil solo si esa persona marcó interés y mientras el empleo está abierto o negocian, o si cerraron un acuerdo. De quien contrata como persona se ve el primer nombre. El nombre completo, el teléfono y la dirección exacta se muestran solo después del acuerdo; se piden al proponer o al aceptar.
- **Rating.** De 1 a 5 con comentario. Se publica cuando ambos calificaron o a los 14 días, para evitar represalias.
- **Cancelar un acuerdo.** Se puede hasta que empieza el trabajo. El perfil muestra cuántos canceló cada persona, y quien se quedó esperando la puede calificar aunque no hubo trabajo. Si cancela el profesional, el empleo vuelve a abrirse para elegir a otro.
- **Revisión.** Si un empleo no combina, el profesional puede explicar por qué sí. Eso cuenta como interés y comparte su perfil. Decide quien publicó, que ve la explicación y lo que falta. Hasta 5 por día.
- **Avisos fuera de la app.** Al teléfono, si la persona los activó; si no, por correo, como mucho uno por hora. No llevan nombres ni mensajes.
- **Límites contra el abuso.** Por persona, 20 empleos y 20 denuncias por día, y 30 mensajes por minuto.

## 3. Ajustes a tu idea por ley y por reglas de las tiendas

| Tu idea | Ajuste | Motivo |
|---|---|---|
| Pedir nivel de experiencia | Niveles (básico, intermedio, avanzado), nunca "mínimo X años" | No se puede exigir más de 6 meses de experiencia comprobada: [CLT, art. 442-A](https://www2.camara.leg.br/legin/fed/lei/2008/lei-11644-10-marco-2008-572781-publicacaooriginal-96080-pl.html). Es una regla para empleo formal; la aplicaría a todo por seguridad |
| Características del empleado | Sin campos de sexo, edad, raza, origen, estado civil, situación familiar ni discapacidad | [Lei 9.029, art. 1](https://www2.camara.leg.br/legin/fed/lei/1995/lei-9029-13-abril-1995-348798-normaatualizada-pl.html) y CLT, art. 373-A |
| Match automático | Mostrar por qué hay compatibilidad y permitir pedir una revisión | [LGPD, art. 20](https://www2.camara.leg.br/legin/fed/lei/2018/lei-13709-14-agosto-2018-787077-normaatualizada-pl.html) |
| Estilo Tinder | Se deslizan empleos, no personas. El empleador ve una lista con las habilidades primero | [Apple, regla 1.2](https://developer.apple.com/app-store/review/guidelines/), excluye apps tipo "hot-or-not". Aplicarla aquí es mi interpretación |
| Monto libre | Aviso si la hora sale a menos del mínimo: R$ 8,30 en 2027 | [Decreto 13.219/2026](https://atlaspublico.com.br/regulacao/dou/decreto-n-13-219-de-23-de-dezembro-de-2026-1067601). La hora sube a R$ 8,72 el 16 de diciembre de 2027 |
| Trabajos en casas | Aviso si superan 2 días por semana | Puede configurar empleo doméstico: [LC 150, art. 1](https://www2.camara.leg.br/legin/fed/leicom/2015/leicomplementar-150-1-junho-2015-780907-publicacaooriginal-147120-pl.html) |
| Registro | Solo mayores de 18, con CPF y fecha de nacimiento verificados | El [ECA Digital, art. 9](https://www2.camara.leg.br/legin/fed/lei/2025/lei-15211-17-setembro-2025-797997-publicacaooriginal-176498-pl.html) prohíbe la autodeclaración de edad en servicios vetados a menores. Un abogado debe confirmar si aplica |
| Entrar con Google | Ofrecer también Sign in with Apple | Apple, regla 4.8 |
| Chat y perfiles | Filtro de contenido, reportar, bloquear y contacto visible | Apple, regla 1.2, y [Google Play](https://support.google.com/googleplay/android-developer/answer/9876937) |
| Cuentas | Borrado de cuenta desde la app y desde la web | Apple, regla 5.1.1(v), y [Google Play](https://support.google.com/googleplay/android-developer/answer/13327111) |

Además hay que guardar los registros de acceso durante 6 meses ([Marco Civil, art. 15](https://www2.camara.leg.br/legin/fed/lei/2014/lei-12965-23-abril-2014-778630-normaatualizada-pl.html)).

## 4. Tecnología

| Parte | Elección | Motivo |
|---|---|---|
| App | Expo (React Native) con TypeScript | Un solo código para web, Android y iOS. [Compila iOS en la nube](https://docs.expo.dev/build/introduction/), sin Mac |
| Backend | Supabase, [región São Paulo](https://supabase.com/docs/guides/platform/regions) | PostgreSQL, login, chat en tiempo real, archivos y tareas programadas en un solo servicio |
| Avisos | Push en Android y iOS; correo y avisos internos en web | Expo [no envía push a navegadores](https://docs.expo.dev/guides/using-push-notifications-services/) |
| Permisos | Reglas por fila en la base de datos | Aunque falle la app, un empleador no puede leer el perfil de quien no se postuló |

**Descartado:** una web empaquetada con Capacitor. Compilar para iOS [exige macOS](https://capacitorjs.com/docs/getting-started/environment-setup) y se acerca más a lo que Apple rechaza como "web reempaquetada" (regla 4.2).

**Prioridad de pruebas:** Android, que tiene aproximadamente entre 74 % y 88 % del mercado móvil de Brasil según el mes de 2026 ([StatCounter](https://gs.statcounter.com/os-market-share/mobile/brazil)).

**Datos principales**

| Grupo | Tablas |
|---|---|
| Catálogo | `zones`, `trades`, `skills` |
| Cuentas | `profiles`, `personal_data`, `worker_profiles`, `worker_skills`, `worker_availability`, `employer_profiles` |
| Empleos | `jobs`, `job_skills`, `matches` (sin responder, interesado, descartado), `minimum_wages` |
| Negociación | `negotiations` (abierta, con acuerdo, terminada), `messages`, `proposals` (con versiones), `contacts`, `job_addresses` |
| Confianza | `ratings`, `reports`, `blocks`, `blocked_words` |
| Sistema | `notifications`, `notice_texts`, `push_tokens`, `emails`, `access_logs` |

## 5. Fases

| Fase | Incluye | Está lista cuando |
|---|---|---|
| 0. Base ✔ | Repositorio, Expo, Supabase, dos idiomas, pruebas automáticas | La app vacía abre en la web y en tu teléfono |
| 1. Cuentas y perfiles ✔ | Registro, rol, habilidades, zona, disponibilidad | Un empleado y un empleador completan su perfil |
| 2. Empleos y match ✔ | Publicar, compatibilidad, tarjetas para deslizar, avisos internos | Publicar un empleo avisa solo a los compatibles |
| 3. Negociación ✔ | Pretendientes, elección, chat, propuestas, acuerdo | Dos cuentas cierran un acuerdo de principio a fin |
| 4. Confianza ✔ | Rating, reportar, bloquear, borrar cuenta, push y correo, pedir revisión de un match, cancelar un acuerdo, límites contra el abuso al publicar y escribir | Se cumplen los ajustes de la sección 3, menos verificar la edad |
| 5. Beta cerrada | Brasília y los 3 rubros, revisión legal, verificar CPF y edad, correo propio, pruebas de las tiendas | Hay acuerdos reales y visto bueno legal |
| 6. Lanzamiento | Web, Google Play y App Store | Está publicada en los tres |

- **Pruebas.** Cada fase incluye pruebas automáticas de permisos, compatibilidad y negociación. Yo pruebo la versión web; en teléfonos reales la pruebas tú con una versión instalable.
- **Lo que falta de las fases 1 a 4.** Probarlas en un teléfono real y con tu proyecto de Supabase, y recibir un aviso y un correo de verdad.
- **CPF y edad.** Se verifican en la fase 5, con el abogado. Hasta entonces vale la fecha de nacimiento declarada: guardar un dato sensible que nadie verifica solo agrega riesgo.
- **Antes de la beta.** Pedir a alguien nativo que revise los textos en portugués y la lista de palabras prohibidas, crear las cuentas para los [avisos](README.md#avisos-con-la-app-cerrada), mandar por ese mismo servicio los correos de registro y traducirlos, exigir la confirmación y quitar `exp://` y `localhost` de las direcciones permitidas en Supabase.
- **Tiempos.** Estimo unas horas de trabajo mío para las fases 0 a 4; es una estimación, no un compromiso. El calendario lo marcan tus revisiones, el abogado y las tiendas.
- **Google Play.** Con una cuenta personal nueva hacen falta [12 testers durante 14 días seguidos](https://support.google.com/googleplay/android-developer/answer/14151465) antes de publicar.
- **Qué medir en la beta.** Empleos con 3 o más pretendientes en 24 horas y negociaciones que terminan en acuerdo.

## 6. Costos

| Concepto | Costo |
|---|---|
| Apple Developer Program | [US$ 99 al año](https://developer.apple.com/programs/whats-included/) |
| Google Play | [US$ 25, una sola vez](https://support.google.com/googleplay/android-developer/answer/6112435) |
| Supabase | [Gratis para desarrollar; desde US$ 25 al mes en producción](https://supabase.com/pricing). El plan gratis se pausa tras una semana sin uso |
| Expo | [Plan gratis con 15 compilaciones de Android y 15 de iOS; de pago desde US$ 19 al mes](https://expo.dev/pricing) |
| Avisos al teléfono | Gratis: los de Android pasan por [Firebase](https://firebase.google.com/pricing) y los de iPhone por Apple |
| Correo | [Resend](https://resend.com/pricing): gratis hasta 100 por día y 3.000 al mes; de pago desde US$ 20 al mes. El de Supabase envía [2 mensajes por hora y solo a miembros de tu organización](https://supabase.com/docs/guides/auth/auth-smtp) |
| Abogado, dominio, verificación de CPF y teléfono | Sin cotizar |

## 7. Riesgos

1. **Competencia directa.** [Closeer](https://play.google.com/store/apps/details?id=com.closeer.closeer_worker) (más de 1 millón de descargas) y [Switch](https://play.google.com/store/apps/details?id=com.switch_app.profissionais) (más de 100 mil) ya operan en Brasil y se actualizaron este mes. Según sus fichas, en Closeer el trabajador espera a que lo llamen y en Switch el sistema elige. Aquí el empleado se postula, el empleador elige y ambos negocian. Conviene confirmar con empleadores reales que esa diferencia les importa.
2. **Pagos.** Closeer ya ofrece billetera y [pago al terminar el trabajo](https://closeer.work/empresas). No tenerlo puede pesar, así que es el primer candidato para la v2.
3. **Relación laboral.** El STF aún no fijaba criterio sobre el vínculo laboral en plataformas (Tema 1291) al 5 de diciembre de 2026, según una [fuente secundaria](https://lopesbahia.com.br/direito-trabalhista/vinculo-de-emprego-motorista-de-aplicativo-stf/). El [Convenio 193 de la OIT](https://www.ilo.org/sites/default/files/2026-06/ILC114-Instrument%20C.193-EN.pdf), de junio de 2026, define "plataforma" de un modo que probablemente incluye esta app. No encontré que Brasil lo haya ratificado.
4. **Arranque.** Sin empleos no llegan empleados, y al revés. Por eso empezamos con una ciudad y 3 rubros.
5. **Seguridad física.** Son desconocidos que se encuentran en persona. La v1 lo reduce con verificación, reportes, bloqueo y dirección oculta hasta el acuerdo.
6. **Obligaciones de las plataformas.** El [Decreto 12.975/2026](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/D12975.htm) pide, entre otras cosas, sede y representante legal en Brasil, un canal permanente de denuncias, responder a quien denuncia y un informe anual. También permite que la autoridad ponga criterios distintos para las pequeñas. El abogado debe decir qué se aplica.

## 8. Fuera de la v1

Pagos con Pix dentro de la app, verificación con documento, invitar empleados, varias vacantes por empleo, push en navegador y monetización.

## 9. Lo que falta decidir

| Decisión | Antes de |
|---|---|
| Nombre definitivo: "Match Empleos" es provisional | Fase 5 |
| Cuentas de las tiendas a nombre de persona o de empresa | Fase 5 |
| Abogado en Brasil: modelo laboral, LGPD, edad mínima, si necesitas empresa allí, reglas de uso y privacidad, y si los registros de acceso deben incluir el puerto de origen | Fase 5 |
| Quién atiende reportes y soporte en portugués | Fase 5 |

**Persona o empresa.** Google reserva la cuenta [personal](https://support.google.com/googleplay/android-developer/answer/13634885) para uso personal o aficionado y pide la de organización para actividades comerciales. Apple muestra como vendedor [tu nombre legal](https://developer.apple.com/support/enrollment/) si la cuenta es de una persona. Las dos piden un número D-U-N-S para una empresa. Depende de lo que diga el abogado sobre tener una empresa en Brasil.
