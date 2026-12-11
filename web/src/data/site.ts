/**
 * Dados institucionais, contactos públicos, doação e Termos de Uso (inline no repositório).
 * ATENÇÃO DE SEGURANÇA: O email administrativo interno NUNCA é exposto aqui.
 */

export const SITE = {
  nome: 'TIC-APRENDE',
  subtitulo: 'Manual Digital de TIC',
  slogan: 'Aprender hoje, transformar o amanhã!',
  subSlogan: 'O conhecimento ao alcance de todos. A tecnologia ao serviço da educação.',
  lema: 'Aprende a praticar e criar com TIC',
  autor: 'Professor Manuel Joaquim Manuel',
  autorCargo:
    'Docente de TIC da Escola Secundária de Mafambisse, Distrito de Dondo, Província de Sofala, Moçambique',
  emailContacto: 'manuelmanueljoaquim807@gmail.com',
  telefoneContacto: '+258862915690',
  telefoneFormatado: '+258 862 915 690',
  descricao:
    'Plataforma educativa digital gratuita de Tecnologias de Informação e Comunicação (7.ª à 12.ª Classe), fiel ao Programa de Ensino Oficial INDE/MEC de Moçambique.',
};

export interface ContactoItem {
  tipo: 'whatsapp' | 'email' | 'sms';
  rotulo: string;
  valor: string;
  descricao: string;
}

export const CONTACTOS: ContactoItem[] = [
  {
    tipo: 'whatsapp',
    rotulo: 'WhatsApp (Suporte directo)',
    valor: '+258862915690',
    descricao: 'Abrir conversa directa com o suporte TIC-APRENDE',
  },
  {
    tipo: 'email',
    rotulo: 'Email',
    valor: 'manuelmanueljoaquim807@gmail.com',
    descricao: 'Dúvidas, sugestões pedagógicas ou parcerias',
  },
  {
    tipo: 'sms',
    rotulo: 'SMS',
    valor: '+258862915690',
    descricao: 'Enviar mensagem de texto rápida',
  },
];

export const DOACAO = {
  emola: {
    nome: 'e-Mola',
    numero: '+258862915690',
    titular: 'Manuel Joaquim Manuel',
    disponivel: true,
  },
  mpesa: {
    nome: 'M-Pesa',
    numero: '', // Adicione o número M-Pesa aqui quando estiver pronto
    titular: 'Manuel Joaquim Manuel',
    disponivel: false,
  },
};

export interface PontoTermos {
  destaque: string;
  texto: string;
}

export interface SeccaoTermos {
  numero: string;
  titulo: string;
  intro?: string;
  pontos: PontoTermos[];
}

export const SECCOES_TERMOS: SeccaoTermos[] = [
  {
    numero: '1',
    titulo: 'Aceitação e Finalidade Educativa da Plataforma',
    intro:
      'O TIC-APRENDE — Aprender hoje, transformar o amanhã! é uma plataforma educativa digital gratuita idealizada pelo Professor Manuel Joaquim Manuel (Docente de TIC da Escola Secundária de Mafambisse, Distrito de Dondo, Província de Sofala, Moçambique), destinada a apoiar estudantes e professores da 7.ª à 12.ª Classe.',
    pontos: [
      {
        destaque: 'Concordância obrigatória:',
        texto:
          'Ao criar conta, aceder ou utilizar qualquer funcionalidade do TIC-APRENDE, o utilizador declara ter lido, compreendido e aceite integralmente estes Termos de Uso e Política de Privacidade.',
      },
      {
        destaque: 'Finalidade exclusivamente escolar e formativa:',
        texto:
          'A plataforma destina-se apenas ao estudo pessoal, à consolidação de conhecimentos, à preparação de aulas e ao desenvolvimento de competências digitais no âmbito educativo.',
      },
      {
        destaque: 'Acesso gratuito:',
        texto:
          'Os conteúdos didácticos disponibilizados no TIC-APRENDE são gratuitos para a comunidade escolar, sendo proibida a cobrança indevida a terceiros pelo acesso à plataforma.',
      },
    ],
  },
  {
    numero: '2',
    titulo: 'Registo de Conta, Veracidade e Segurança de Acesso',
    pontos: [
      {
        destaque: 'Dados verdadeiros e actualizados:',
        texto:
          'O utilizador compromete-se a fornecer informações exactas no registo (nome, celular, nível de Estudante ou Professor, classe, escola e email), evitando identidades falsas ou contas duplicadas abusivas.',
      },
      {
        destaque: 'Responsabilidade pelas credenciais:',
        texto:
          'A conta é pessoal e intransmissível. Cada utilizador é responsável pela guarda da sua senha e por todas as actividades realizadas na sua sessão, dispondo da opção "Esqueci a senha" para recuperação segura por email.',
      },
      {
        destaque: 'Autenticação protegida:',
        texto:
          'O acesso é gerido com encriptação HTTPS/TLS e Firebase Authentication, sendo todas as áreas de estudo, exercícios, progresso, biblioteca e perfil protegidas contra acesso anónimo.',
      },
    ],
  },
  {
    numero: '3',
    titulo: 'Propriedade Intelectual e Todos os Direitos Reservados',
    pontos: [
      {
        destaque: 'Direitos reservados ao TIC-APRENDE:',
        texto:
          'Todos os direitos relativos à marca TIC-APRENDE, ao logotipo oficial, ao design, ao código-fonte, à organização pedagógica dos conteúdos, aos resumos, às sugestões metodológicas e ao banco de questões de avaliação são reservados ao TIC-APRENDE e ao seu fundador, Professor Manuel Joaquim Manuel.',
      },
      {
        destaque: 'Referência curricular oficial:',
        texto:
          'Os temas e objectivos seguem os Programas de Ensino Oficiais de TIC (INDE/MEC de Moçambique), mas a redacção didáctica, as sínteses, as explicações e a estrutura interactiva constituem obra educativa original protegida pela legislação de direitos de autor.',
      },
      {
        destaque: 'Preservação da autoria:',
        texto:
          'Em qualquer utilização pedagógica autorizada (como apontamentos em sala de aula), é obrigatório manter intactos o nome TIC-APRENDE, o logotipo e a identificação de origem.',
      },
    ],
  },
  {
    numero: '4',
    titulo: 'Proibição de Cópia, Plágio, Extracção em Massa e Uso Comercial',
    pontos: [
      {
        destaque: 'Cópia e redistribuição proibidas:',
        texto:
          'É estritamente proibido copiar, plagiar, republicar ou distribuir os conteúdos, resumos ou banco de perguntas do TIC-APRENDE noutros sites, aplicativos, grupos pagos ou apostilas comerciais sem autorização prévia e por escrito do fundador.',
      },
      {
        destaque: 'Proibição de raspagem automática (scraping):',
        texto:
          'Não é permitido utilizar robôs, scripts automatizados, crawlers ou ferramentas de extracção em massa para descarregar a base de dados, perguntas ou manuais da plataforma.',
      },
      {
        destaque: 'Proibição de comercialização:',
        texto:
          'É expressamente proibida a venda, aluguer ou exploração económica de apontamentos em PDF, exercícios ou ficheiros obtidos através do TIC-APRENDE.',
      },
    ],
  },
  {
    numero: '5',
    titulo: 'Prevenção de Abuso de Uso e Condutas Proibidas',
    pontos: [
      {
        destaque: 'Integridade dos servidores:',
        texto:
          'É estritamente proibido tentar sobrecarregar a plataforma (ataques DDoS), realizar tentativas repetidas de adivinhação de senhas (brute force), explorar vulnerabilidades, injectar código malicioso ou tentar aceder a áreas restritas sem autorização.',
      },
      {
        destaque: 'Protecção automática contra abuso:',
        texto:
          'Os servidores aplicam limitação de taxa (rate limiting), sanitização rigorosa e monitorização de segurança. Tentativas de abuso podem resultar no bloqueio imediato do acesso.',
      },
      {
        destaque: 'Respeito à comunidade educativa:',
        texto:
          'É proibido utilizar os canais de contacto ou campos de perfil para enviar spam, linguagem ofensiva, conteúdo ilícito ou propaganda não autorizada.',
      },
    ],
  },
  {
    numero: '6',
    titulo: 'Uso dos Apontamentos em PDF e da Biblioteca Digital',
    pontos: [
      {
        destaque: 'Privilégio para Estudantes e Professores:',
        texto:
          'Tanto estudantes como professores podem gerar e baixar apontamentos em PDF dos subtemas estudados e pré-visualizar ou baixar materiais da Biblioteca Digital exclusivamente para fins de estudo individual e apoio às aulas.',
      },
      {
        destaque: 'Proibição de adulteração do timbre oficial:',
        texto:
          'Não é permitido apagar o cabeçalho, o logotipo ou os créditos do TIC-APRENDE nos PDFs gerados pela plataforma nem apresentá-los como obra de terceiros.',
      },
    ],
  },
  {
    numero: '7',
    titulo: 'Privacidade, Protecção de Dados e Foto Guardada Localmente',
    pontos: [
      {
        destaque: 'Recolha mínima de dados:',
        texto:
          'Recolhemos apenas os dados essenciais ao funcionamento pedagógico: nome, celular, nível (Estudante/Professor), classe, escola, email, histórico de pontuações (0 a 20 valores e percentagem) e caderno de Meus Erros.',
      },
      {
        destaque: 'Foto de perfil 100% local:',
        texto:
          'Quando o utilizador adiciona uma foto de perfil, a imagem é comprimida e guardada exclusivamente na memória local do seu dispositivo/navegador (localStorage) e nunca é enviada nem armazenada na nuvem.',
      },
      {
        destaque: 'Zero venda de dados pessoais:',
        texto:
          'Os dados pessoais dos estudantes e professores nunca são vendidos, alugados nem partilhados com terceiros para fins publicitários ou comerciais.',
      },
    ],
  },
  {
    numero: '8',
    titulo: 'Disponibilidade, Qualidade Pedagógica e Responsabilidade',
    pontos: [
      {
        destaque: 'Ferramenta complementar ao ensino:',
        texto:
          'O TIC-APRENDE é um recurso digital complementar de aprendizagem e não substitui a frequência escolar, o acompanhamento do professor em sala de aula nem as avaliações oficiais da escola.',
      },
      {
        destaque: 'Melhoria contínua:',
        texto:
          'Embora haja rigor permanente na revisão dos conteúdos e questões, a equipa reserva-se o direito de corrigir, actualizar ou expandir materiais a qualquer momento para garantir alinhamento curricular.',
      },
    ],
  },
  {
    numero: '9',
    titulo: 'Suspensão de Acesso e Alterações aos Termos',
    pontos: [
      {
        destaque: 'Medidas em caso de violação:',
        texto:
          'O incumprimento destes Termos — especialmente em casos de cópia comercial, tentativa de invasão ou abuso de uso — autoriza a suspensão ou eliminação imediata da conta sem aviso prévio.',
      },
      {
        destaque: 'Actualizações:',
        texto:
          'Estes Termos podem ser actualizados periodicamente para acompanhar o crescimento do TIC-APRENDE. A continuidade do uso da plataforma após actualizações representa concordância com a versão vigente.',
      },
    ],
  },
  {
    numero: '10',
    titulo: 'Contacto Oficial, Denúncias e Eliminação de Conta',
    pontos: [
      {
        destaque: 'Canais oficiais de contacto:',
        texto:
          'Para dúvidas sobre privacidade, pedidos de autorização pedagógica, denúncias de uso indevido ou solicitação de eliminação definitiva da sua conta e dos seus dados, contacte-nos pelo email manuelmanueljoaquim807@gmail.com ou pelo WhatsApp +258 862 915 690.',
      },
      {
        destaque: 'Identificação do projecto:',
        texto:
          'TIC-APRENDE — Aprender hoje, transformar o amanhã! Fundado pelo Professor Manuel Joaquim Manuel, Docente de TIC da Escola Secundária de Mafambisse, Distrito de Dondo, Província de Sofala, Moçambique.',
      },
    ],
  },
];
