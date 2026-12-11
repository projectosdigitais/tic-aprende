export interface LimitadorTaxa {
  limit(opcoes: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  RL_GERAL: LimitadorTaxa;
  RL_SENSIVEL: LimitadorTaxa;
  ALLOWED_ORIGINS: string;
  FIREBASE_PROJECT_ID: string;
  ADMIN_EMAILS?: string;
  SUPABASE_URL?: string;
  SUPABASE_KEY?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_BUCKET?: string;
  SUPABASE_TABELA?: string;
}

export interface Utilizador {
  uid: string;
  email: string | null;
  provedor: string;
}

export type AppEnv = {
  Bindings: Env;
  Variables: { utilizador: Utilizador };
};

export interface LivroBiblioteca {
  id: string;
  classe: number | null;
  titulo: string;
  categoria: 'manual' | 'programa' | 'guia';
  autor: string;
  descricao: string;
  caminho: string | null;
  tamanho_kb: number | null;
  disponivel: boolean;
  publicado?: boolean;
  origem?: 'tabela' | 'storage' | 'catalogo';
}
