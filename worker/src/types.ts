export interface LimitadorTaxa {
  limit(opcoes: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  DB: D1Database;
  RL_GERAL: LimitadorTaxa;
  RL_SENSIVEL: LimitadorTaxa;
  ALLOWED_ORIGINS: string;
  FIREBASE_PROJECT_ID: string;
  // Segredos (definidos via `wrangler secret put` no GitHub Actions)
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;
  SYNC_SECRET?: string;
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
