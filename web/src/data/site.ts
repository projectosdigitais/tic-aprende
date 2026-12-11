/**
 * Dados institucionais, contactos, sobre, termos e doações (inline no repositório).
 */

export const SITE = {
  nome: 'TIC-APRENDE',
  subtitulo: 'Manual Digital de TIC',
  lema: 'Aprende a praticar e criar com TIC',
  autor: 'Professor Manuel Joaquim Manuel',
  descricao:
    'Plataforma digital gratuita de Tecnologias de Informação e Comunicação (7ª à 12ª Classe), fiel ao Programa de Ensino Oficial INDE/MEC de Moçambique.',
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
    valor: 'projectosdigitais08@gmail.com',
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
    numero: '', // Adicione o seu número M-Pesa aqui quando estiver pronto
    titular: 'Manuel Joaquim Manuel',
    disponivel: false,
  },
};

export interface SeccaoTermos {
  numero: string;
  titulo: string;
  paragrafos: string[];
  lista?: string[];
}

export const SECCOES_TERMOS: SeccaoTermos[] = [
  {
    numero: '1',
    titulo: 'Objecto e Utilização da Plataforma',
    paragrafos: [
      'O TIC-APRENDE é uma plataforma educativa digital dedicada ao ensino e aprendizagem de Tecnologias de Informação e Comunicação (TIC) para estudantes e professores da 7ª à 12ª Classe.',
      'Ao criar conta ou utilizar a plataforma, o utilizador compromete-se a fornecer informações verdadeiras e a fazer uso responsável dos conteúdos exclusivamente para fins escolares, académicos e de formação pessoal.',
    ],
  },
  {
    numero: '2',
    titulo: 'Registo de Conta e Segurança',
    paragrafos: [
      'O acesso às áreas de estudo, exercícios, progresso, biblioteca e perfil exige autenticação através de Conta Google ou Email e Senha, gerida com segurança pelo Firebase Authentication.',
    ],
    lista: [
      'Cada utilizador é responsável pela confidencialidade da sua senha de acesso.',
      'Em caso de esquecimento da senha, está disponível a recuperação segura por email na página de login.',
      'É proibido tentar aceder indevidamente a contas de terceiros ou explorar vulnerabilidades dos servidores.',
    ],
  },
  {
    numero: '3',
    titulo: 'Privacidade e Protecção de Dados',
    paragrafos: [
      'Recolhemos apenas os dados estritamente necessários para personalizar o seu estudo e acompanhar a sua evolução académica:',
    ],
    lista: [
      'Dados do perfil: nome, número de celular, nível (Estudante ou Professor), classe, escola e endereço de email.',
      'Dados de aprendizagem: histórico de pontuações (0 a 20 valores e percentagem) e caderno de Meus Erros para revisão.',
      'Foto de perfil: quando opta por carregar uma foto no seu perfil, a imagem é guardada exclusivamente na memória local do seu dispositivo/navegador e nunca é enviada para a nuvem.',
      'Os seus dados nunca são vendidos nem partilhados com terceiros para fins comerciais.',
    ],
  },
  {
    numero: '4',
    titulo: 'Propriedade Intelectual e Conteúdos',
    paragrafos: [
      'Os conteúdos didácticos, resumos, sugestões metodológicas e questões de avaliação foram organizados de acordo com o Programa Oficial de Ensino de TIC (INDE/MEC).',
      'Os apontamentos em PDF gerados na conta de Professor destinam-se ao apoio à preparação de aulas e uso educativo, não sendo autorizada a comercialização indevida da plataforma ou dos seus materiais.',
    ],
  },
  {
    numero: '5',
    titulo: 'Disponibilidade e Actualizações',
    paragrafos: [
      'A equipa do TIC-APRENDE trabalha continuamente para melhorar os conteúdos, a biblioteca digital e a estabilidade do serviço, podendo actualizar funcionalidades ou estes Termos sempre que necessário para melhor servir a comunidade escolar.',
    ],
  },
  {
    numero: '6',
    titulo: 'Contacto e Eliminação de Dados',
    paragrafos: [
      'Se tiver dúvidas sobre estes Termos de Uso e Privacidade ou pretender solicitar a eliminação definitiva da sua conta e dos seus dados, contacte-nos através do email projectosdigitais08@gmail.com ou pelo WhatsApp de suporte (+258862915690).',
    ],
  },
];
