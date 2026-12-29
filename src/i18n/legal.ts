import type { Language } from '.';

export type LegalPage = { title: string; intro: string; sections: { title: string; text: string[] }[] };

// Son borradores. Antes de la beta los tiene que revisar un abogado, y hay que decir quién es el responsable.
// Cada frase describe lo que la app hace hoy: si cambia una cosa, hay que cambiar la otra.

export const rules: Record<Language, LegalPage> = {
  pt: {
    title: 'Regras de uso',
    intro: 'Valem para todas as pessoas que usam o app. Versão provisória de 29 de dezembro de 2026: falta a revisão de um advogado.',
    sections: [
      {
        title: 'O que o app faz',
        text: [
          'Mostra a cada profissional os trabalhos que combinam com seu perfil e abre uma conversa entre as duas pessoas.',
          'Não contrata, não paga e não garante o trabalho. O acordo e o pagamento são direto entre vocês.',
        ],
      },
      {
        title: 'Quem pode usar',
        text: ['Pessoas com 18 anos ou mais, com dados verdadeiros. Cada conta é de uma só pessoa ou empresa.'],
      },
      {
        title: 'O que não é permitido',
        text: [
          'Aplicar golpes: cobrar para dar trabalho, pedir dinheiro adiantado, senhas ou códigos.',
          'Ofender, ameaçar, perseguir ou assediar.',
          'Discriminar por sexo, idade, cor, origem, religião, deficiência, situação familiar ou qualquer outro motivo. A lei proíbe.',
          'Oferecer trabalho ilegal, sexual, para menores de 18 anos ou perigoso sem a proteção necessária.',
          'Mentir no perfil, no trabalho ou em uma avaliação.',
          'Escrever telefone, endereço ou documentos no perfil, no trabalho ou em uma avaliação. O telefone e o endereço aparecem sozinhos depois do acordo.',
        ],
      },
      {
        title: 'Acordos e avaliações',
        text: [
          'Quando as duas pessoas aceitam as mesmas condições, o acordo fica fechado. Cumpra o que combinou.',
          'Dá para cancelar até a hora de começar. O cancelamento aparece no perfil de quem cancelou, e a outra pessoa pode avaliar.',
          'Depois do trabalho, cada pessoa tem 14 dias para avaliar a outra. As avaliações aparecem quando as duas avaliaram ou quando o prazo termina.',
        ],
      },
      {
        title: 'Denunciar e bloquear',
        text: [
          'Cada conversa, trabalho, perfil e avaliação tem um botão para denunciar. A pessoa denunciada não fica sabendo quem denunciou.',
          'Se você bloquear alguém, vocês deixam de se encontrar no app.',
          'Em perigo, ligue para a polícia: 190.',
        ],
      },
      {
        title: 'O que acontece com quem não segue as regras',
        text: [
          'O app recusa textos com palavras ofensivas.',
          'Analisamos as denúncias e podemos apagar o conteúdo ou suspender a conta. O que ela tinha em aberto termina, e a pessoa não consegue mais entrar.',
          'Se você acha que erramos, escreva para a gente e revisamos.',
        ],
      },
    ],
  },
  es: {
    title: 'Reglas de uso',
    intro: 'Valen para todas las personas que usan la app. Versión provisional del 29 de diciembre de 2026: falta la revisión de un abogado.',
    sections: [
      {
        title: 'Qué hace la app',
        text: [
          'Le muestra a cada profesional los empleos que combinan con su perfil y abre una conversación entre las dos personas.',
          'No contrata, no paga y no garantiza el trabajo. El acuerdo y el pago son directamente entre ustedes.',
        ],
      },
      {
        title: 'Quién la puede usar',
        text: ['Personas de 18 años o más, con datos verdaderos. Cada cuenta es de una sola persona o empresa.'],
      },
      {
        title: 'Qué no está permitido',
        text: [
          'Estafar: cobrar para dar trabajo, pedir dinero por adelantado, contraseñas o códigos.',
          'Ofender, amenazar, perseguir o acosar.',
          'Discriminar por sexo, edad, color, origen, religión, discapacidad, situación familiar o cualquier otro motivo. La ley lo prohíbe.',
          'Ofrecer trabajo ilegal, sexual, para menores de 18 años o peligroso sin la protección necesaria.',
          'Mentir en el perfil, en el empleo o en una calificación.',
          'Escribir teléfono, dirección o documentos en el perfil, en el empleo o en una calificación. El teléfono y la dirección aparecen solos después del acuerdo.',
        ],
      },
      {
        title: 'Acuerdos y calificaciones',
        text: [
          'Cuando las dos personas aceptan las mismas condiciones, el acuerdo queda cerrado. Cumple lo que acordaste.',
          'Se puede cancelar hasta la hora de empezar. La cancelación aparece en el perfil de quien canceló, y la otra persona puede calificar.',
          'Después del trabajo, cada persona tiene 14 días para calificar a la otra. Las calificaciones aparecen cuando las dos calificaron o cuando termina el plazo.',
        ],
      },
      {
        title: 'Denunciar y bloquear',
        text: [
          'Cada conversación, empleo, perfil y calificación tiene un botón para denunciar. La persona denunciada no se entera de quién denunció.',
          'Si bloqueas a alguien, dejan de encontrarse en la app.',
          'Si estás en peligro, llama a la policía: 190.',
        ],
      },
      {
        title: 'Qué pasa con quien no sigue las reglas',
        text: [
          'La app rechaza textos con palabras ofensivas.',
          'Analizamos las denuncias y podemos borrar el contenido o suspender la cuenta. Lo que tenía en curso termina, y la persona ya no puede entrar.',
          'Si crees que nos equivocamos, escríbenos y lo revisamos.',
        ],
      },
    ],
  },
};

export const privacy: Record<Language, LegalPage> = {
  pt: {
    title: 'Privacidade',
    intro:
      'O que o app guarda sobre você, quem vê e por quanto tempo. Versão provisória de 29 de dezembro de 2026: falta a revisão de um advogado e dizer quem é o responsável pelos dados.',
    sections: [
      {
        title: 'Quem vê seus dados',
        text: [
          'Só você: seu e-mail, sua data de nascimento e o idioma em que usa o app.',
          'Se você é profissional, seu nome e seu perfil aparecem só para quem publicou um trabalho em que você marcou interesse.',
          'Se você contrata, seu primeiro nome ou o nome da empresa, o que você conta de si e seus trabalhos aparecem para os profissionais.',
          'Com um acordo, vocês veem o telefone um do outro, e o profissional vê também o endereço e o nome completo de quem contrata. Isso some se o acordo é cancelado ou 14 dias depois do trabalho.',
          'A conversa é só das duas pessoas e continua guardada para elas. Se uma denuncia, quem analisa também lê.',
          'As avaliações aparecem no perfil de quem as recebeu, sem o nome de quem escreveu.',
        ],
      },
      {
        title: 'Como o app decide o que combina',
        text: [
          'Compara as habilidades, a distância e os horários, de forma automática. Não usa sua idade nem suas avaliações.',
          'Se um trabalho não combina e você acha que sim, peça uma revisão: quem decide é quem publicou.',
        ],
      },
      {
        title: 'Quem mais recebe dados',
        text: [
          'Quem administra o app, para atender denúncias e resolver problemas.',
          'A Supabase, que guarda os dados em São Paulo.',
          'A Resend, que envia os avisos por e-mail, e a Expo com o Google ou a Apple, que levam os avisos ao celular. São empresas de fora do Brasil, e esses avisos não têm nomes nem mensagens.',
        ],
      },
      {
        title: 'Por quanto tempo guardamos',
        text: [
          'Enquanto você tiver conta. Você corrige seus dados em Perfil e pode excluir a conta quando quiser.',
          'Se você excluir a conta, ficam sem seu nome as condições dos acordos e as estrelas que você deu.',
          'O dia, a hora e o endereço IP de cada acesso: 6 meses, mesmo sem conta. É o que pede o Marco Civil da Internet (art. 15).',
          'O código que identifica seu celular, se você ativar os avisos: até sair da conta ou passar 60 dias sem abrir o app.',
          'As denúncias, com uma cópia do que foi denunciado: até 6 meses depois de resolvidas.',
        ],
      },
      {
        title: 'Seus direitos',
        text: [
          'Você pode pedir uma cópia dos seus dados, corrigir, apagar ou perguntar o que fazemos com eles (LGPD, art. 18). Escreva para a gente.',
        ],
      },
    ],
  },
  es: {
    title: 'Privacidad',
    intro:
      'Qué guarda la app sobre ti, quién lo ve y por cuánto tiempo. Versión provisional del 29 de diciembre de 2026: falta la revisión de un abogado y decir quién es el responsable de los datos.',
    sections: [
      {
        title: 'Quién ve tus datos',
        text: [
          'Solo tú: tu correo, tu fecha de nacimiento y el idioma en que usas la app.',
          'Si eres profesional, tu nombre y tu perfil aparecen solo para quien publicó un empleo en el que marcaste interés.',
          'Si contratas, tu primer nombre o el nombre de la empresa, lo que cuentas de ti y tus empleos aparecen para los profesionales.',
          'Con un acuerdo, cada uno ve el teléfono del otro, y el profesional ve también la dirección y el nombre completo de quien contrata. Eso desaparece si el acuerdo se cancela o 14 días después del trabajo.',
          'La conversación es solo de las dos personas y les queda guardada. Si una la denuncia, quien la analiza también la lee.',
          'Las calificaciones aparecen en el perfil de quien las recibió, sin el nombre de quien las escribió.',
        ],
      },
      {
        title: 'Cómo decide la app qué combina',
        text: [
          'Compara las habilidades, la distancia y los horarios, de forma automática. No usa tu edad ni tus calificaciones.',
          'Si un empleo no combina y crees que sí, pide una revisión: decide quien lo publicó.',
        ],
      },
      {
        title: 'Quién más recibe datos',
        text: [
          'Quien administra la app, para atender denuncias y resolver problemas.',
          'Supabase, que guarda los datos en São Paulo.',
          'Resend, que envía los avisos por correo, y Expo con Google o Apple, que llevan los avisos al teléfono. Son empresas de fuera de Brasil, y esos avisos no tienen nombres ni mensajes.',
        ],
      },
      {
        title: 'Cuánto tiempo los guardamos',
        text: [
          'Mientras tengas cuenta. Corriges tus datos en Perfil y puedes borrar la cuenta cuando quieras.',
          'Si borras la cuenta, quedan sin tu nombre las condiciones de los acuerdos y las estrellas que diste.',
          'El día, la hora y la dirección IP de cada acceso: 6 meses, aunque no tengas cuenta. Lo pide el Marco Civil da Internet (art. 15).',
          'El código que identifica tu teléfono, si activas los avisos: hasta que salgas de la cuenta o pases 60 días sin abrir la app.',
          'Las denuncias, con una copia de lo denunciado: hasta 6 meses después de resolverse.',
        ],
      },
      {
        title: 'Tus derechos',
        text: [
          'Puedes pedir una copia de tus datos, corregirlos, borrarlos o preguntar qué hacemos con ellos (LGPD, art. 18). Escríbenos.',
        ],
      },
    ],
  },
};
