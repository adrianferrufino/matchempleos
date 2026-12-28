export const pt = {
  home: {
    tagline: 'Trabalhos de poucos dias, combinados direto entre contratante e profissional.',
    stage: 'Versão inicial: o cadastro chega na próxima fase.',
    switchLanguage: 'Ver en español',
  },
  server: {
    checking: 'Verificando o servidor…',
    connected: 'Servidor conectado',
    failed: 'Não foi possível conectar ao servidor',
    notConfigured: 'Servidor ainda não configurado',
  },
};

/** El portugués define las claves: si a otro idioma le falta una, el proyecto no compila. */
export type Translations = typeof pt;
