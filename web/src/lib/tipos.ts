export type Nivel = 'estudante' | 'professor';

export interface Perfil {
  nome: string;
  celular: string;
  nivel: Nivel;
  classe: number | null;
  escola: string;
  email: string | null;
  provedor: string | null;
  criadoEm: string | null;
}

export interface Contacto {
  tipo: 'whatsapp' | 'email' | 'sms';
  valor: string;
  rotulo: string;
}

export interface ConfigApp {
  configuracoes: Record<string, string>;
  contactos: Contacto[];
}

export interface LicaoResumo {
  id: number;
  slug: string;
  titulo: string;
  tema?: string;
  subtema?: string;
  resumo: string;
  duracao_min: number;
}

export interface Unidade {
  id: number;
  titulo: string;
  descricao: string;
  trimestre?: string;
  numero?: number;
  licoes: LicaoResumo[];
}

export interface Licao {
  id: number;
  slug: string;
  titulo: string;
  resumo: string;
  conteudo: string;
  duracao_min: number;
  unidade: string;
  unidade_numero?: number;
  disciplina?: string;
  trimestre?: string;
  tema?: string;
  subtema?: string;
  objectivos?: string;
  sugestoes?: string;
  classe: number;
  actualizado_em: string;
}

export interface ExercicioResumo {
  id: number;
  titulo: string;
  descricao: string;
  dificuldade: 'facil' | 'medio' | 'dificil';
  classe: number;
  trimestre?: string;
  total_perguntas: number;
}

export interface Pergunta {
  id: number;
  enunciado: string;
  tipo?: 'multipla' | 'vf';
  opcoes: { id: number; texto: string }[];
}

export interface Correccao {
  total: number;
  acertos: number;
  percentagem: number;
  correccao: {
    perguntaId: number;
    escolhida: number | null;
    correcta: number | null;
    acertou: boolean;
    explicacao: string;
  }[];
}

export interface Livro {
  id: number;
  classe: number | null;
  titulo: string;
  autor: string;
  descricao: string;
  capa_url: string | null;
  ficheiro_url: string | null;
}

export interface Pagina {
  slug: string;
  titulo: string;
  conteudo: string;
  actualizado_em: string;
}
