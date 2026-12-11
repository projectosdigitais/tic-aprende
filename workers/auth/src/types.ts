export interface LimitadorTaxa {
  limit(opcoes: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  RL_GERAL: LimitadorTaxa;
  RL_SENSIVEL: LimitadorTaxa;
  ALLOWED_ORIGINS: string;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;
  ADMIN_EMAILS?: string;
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
