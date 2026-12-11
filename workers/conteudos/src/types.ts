export interface LimitadorTaxa {
  limit(opcoes: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  DB: D1Database;
  RL_GERAL: LimitadorTaxa;
  RL_SENSIVEL: LimitadorTaxa;
  ALLOWED_ORIGINS: string;
  FIREBASE_PROJECT_ID: string;
  ADMIN_EMAILS?: string;
  SYNC_SECRET?: string;
  SHEETS_WEBHOOK_URL?: string;
}

export interface Utilizador {
  uid: string;
  email: string | null;
}

export type AppEnv = {
  Bindings: Env;
  Variables: { utilizador: Utilizador };
};

export interface LinhaClasse {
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
  perguntas: string;
  opcoes: string;
  respostas: string;
  explicacao: string;
  sugestoes: string;
  ordem: number;
}
