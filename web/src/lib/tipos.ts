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

export interface UnidadeFiltro {
  numero: number;
  trimestre: string;
  titulo: string;
  total_temas: number;
  total_subtemas: number;
}

export interface TemaFiltro {
  tema: string;
  numero_unidade_tematica: number;
  trimestre: string;
  total_subtemas: number;
}

export interface SubtemaFiltro {
  id: number;
  trimestre: string;
  numero_unidade_tematica: number;
  unidade_titulo: string;
  tema: string;
  subtema: string;
}

export interface ConteudoSubtema {
  id: number;
  classe: number;
  disciplina: string;
  trimestre: string;
  numero_unidade_tematica: number;
  unidade_titulo: string;
  tema: string;
  subtema: string;
  conteudos: string;
  resumo: string;
  objectivos: string;
  sugestoes: string;
  total_perguntas: number;
}

export interface PerguntaGerada {
  chave: string;
  linhaId: number;
  numero: number;
  classe: number;
  trimestre: string;
  tema: string;
  subtema: string;
  tipo: 'multipla' | 'vf';
  enunciado: string;
  opcoes: { codigo: string; texto: string }[];
}

export interface ResultadoCorreccao {
  chave: string;
  acertou: boolean;
  respostaCorrecta: string;
  textoRespostaCorrecta: string;
  textoRespostaEscolhida: string;
  explicacao: string;
  enunciado: string;
  tema: string;
  subtema: string;
  trimestre: string;
  classe: number;
}

export interface ErroGuardado {
  id: string;
  classe: number;
  trimestre: string;
  tema: string;
  subtema: string;
  enunciado: string;
  respostaUtilizador: string;
  respostaCorrecta: string;
  explicacao: string;
  actualizadoEm?: string;
}

export interface RegistoProgresso {
  id: string;
  classe: number;
  trimestre: string;
  tema: string;
  subtema: string;
  acertos: number;
  total: number;
  percentagem: number;
  nota20: number;
  criadoEm: string;
}

export interface ResumoProgresso {
  totalSessoes: number;
  totalPerguntas: number;
  totalAcertos: number;
  mediaPercentagem: number;
  mediaNota20: number;
  melhorNota20: number;
}

export interface ProgressoPorClasse {
  classe: number;
  sessoes: number;
  acertos: number;
  total: number;
  percentagem: number;
  nota20: number;
}

export interface RespostaProgresso {
  resumo: ResumoProgresso;
  porClasse: ProgressoPorClasse[];
  historico: RegistoProgresso[];
}

export interface Livro {
  id: string;
  classe: number | null;
  titulo: string;
  categoria: 'manual' | 'programa' | 'guia';
  autor: string;
  descricao: string;
  caminho: string | null;
  tamanho_kb: number | null;
  disponivel: boolean;
}
