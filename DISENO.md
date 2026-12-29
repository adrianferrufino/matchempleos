# Reglas de diseño

Dos corrientes: **bento** para ordenar y **vidrio** para las superficies. Salen de estas guías, adaptadas a una app que se usa sobre todo en el teléfono:

- [Bento Grid Layout Design Guide](https://www.setproduct.com/blog/bento-grid-layout-design-guide), de Setproduct
- [Glassmorphism](https://www.nngroup.com/articles/glassmorphism/), de Nielsen Norman Group

Las medidas viven en `src/theme.ts` y los mosaicos en `src/components/bento.tsx`.

## Bento

| Regla | Aquí |
|---|---|
| Un solo espacio y un solo radio | 12 y 24 px. Por dentro: 16 px de margen y radio 8 |
| Filas de altura compartida | 104 px como mínimo; crecen si el texto lo necesita |
| El tamaño indica la importancia | Un único mosaico principal de 2 × 2 por pantalla |
| Mosaicos chicos, contenido chico | En 1 × 1 va un dato, un ícono o una etiqueta; nunca un párrafo |
| El orden de lectura es el del código | Nada se reordena solo para llenar huecos |
| Conjuntos cerrados | Sirve para el inicio y el perfil. Los formularios y las listas que crecen, como la de empleos, van en una columna |

**Diferencia con la guía:** en el teléfono usamos 2 unidades de ancho en lugar de 1, como los widgets, para ver el perfil casi sin desplazarse. En pantallas anchas son 4. Con letra muy grande pasa a una columna.

## Vidrio

| Regla | Aquí |
|---|---|
| Necesita algo detrás | Un fondo de azulejos geométricos, propio, que recuerda a los de Brasília |
| Con moderación | Solo los mosaicos y la barra de pestañas. El mosaico principal es verde liso y los formularios son casi opacos |
| El texto se lee sobre cualquier parte del fondo | Contraste de 4,5:1, o de 3:1 en letra grande e íconos. Se mide sobre la imagen, no sobre el color teórico |
| Más desenfoque es mejor que menos | Desenfoque alto, fondo aclarado y borde blanco fino |
| Respetar a quien pide menos transparencia o más contraste | `useSolidSurfaces` cambia el vidrio por blanco liso |

En Android 11 o anterior no hay desenfoque: queda solo el fondo aclarado.

## Tarjetas y listas

| Regla | Aquí |
|---|---|
| Se deslizan empleos, nunca personas | Los interesados llegan en una lista, con las habilidades antes que el nombre |
| Todo gesto tiene su botón | "Agora não" y "Tenho interesse" hacen lo mismo que deslizar |
| Nada cambia bajo el dedo | Si llega un empleo mejor, espera debajo de la tarjeta que se está mirando |
| Lo que se responde se puede deshacer | "Desfazer" aparece después de cada respuesta |
| Se dice por qué combina | Cada requisito lleva su resultado. Si falta algo del perfil, al tocarlo se corrige |
| El color nunca va solo | Todo estado tiene además un ícono o un texto |
| Las listas largas no son de vidrio | Desenfocar decenas de filas sería lento: son casi opacas |
| Cuatro pestañas, siempre a la vista | Abajo en el teléfono y arriba en pantallas anchas |

## Negociación

| Regla | Aquí |
|---|---|
| Lo acordado está siempre a la vista | Encima de la conversación: a quién le toca responder y las condiciones que valen ahora |
| La conversación no se mueve sola | Sigue el final, salvo que la persona haya subido a leer |
| Un mensaje que no salió se ve | Queda con el motivo, "Tentar de novo" y "Apagar" mientras la app siga abierta, y no se repite |
| Se dice qué cambió | Cada diferencia con lo publicado muestra también el valor anterior |
| Nadie acepta algo que cambió mientras lo leía | "Aceitar e fechar acordo" desaparece hasta tocar "Já conferi" |
| Un dato privado se explica donde se pide | Bajo el teléfono y la dirección dice quién los ve y cuándo |

## Confianza

| Regla | Aquí |
|---|---|
| Las estrellas nunca van solas | Siempre dicen cuántas personas calificaron, cuántos trabajos hizo y cuántos acuerdos canceló |
| Quien empieza no queda mal parado | Dice "Ainda sem avaliações", no cero estrellas |
| Se explica la consecuencia antes de confirmar | "O cancelamento aparece no seu perfil, e Carla pode avaliar você." |
| Una pregunta se responde con "Não" | Nunca con "Cancelar", que se confundiría con cancelar el acuerdo |
| Con el teclado no se pierde el lugar | El foco pasa a la pregunta y al cerrarla vuelve al botón que la abrió |
| Denunciar y bloquear están detrás del mismo banderín | Una sola pantalla para las dos cosas, y el botón dice cuál va a hacer. Al terminar, confirma que llegó |
| Lo que decide la app se puede discutir | Un empleo que no combina explica qué falta y ofrece "Pedir revisão". Quien contrata ve eso mismo y la explicación, en vez de una puntuación |
| El permiso de avisos del teléfono se pide con un botón | Nunca al abrir la app: primero se explica para qué sirve |
| Se dice quién se entera | "A outra pessoa não fica sabendo quem denunciou." |
| Las reglas, la privacidad y borrar la cuenta se abren sin haber entrado | Al pie del inicio y en Perfil → Conta e ajuda |

## Textos

- El portugués manda; el español debe decir lo mismo.
- "Profissional" y "Contratante", nunca "empregado". Las habilidades nombran la tarea y no a la persona: "Limpeza residencial", no "faxineira".
- Los botones dicen lo que hacen. Los errores dicen cómo resolverlos.
