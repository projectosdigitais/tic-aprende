import { obterAuth } from './firebase';

const AUTH_BASE = (process.env.NEXT_PUBLIC_AUTH_API_URL || '').replace(/\/+$/, '');
const CONTEUDOS_BASE = (process.env.NEXT_PUBLIC_CONTEUDOS_API_URL || '').replace(/\/+$/, '');

export class ErroApi extends Error {
  estado: number;
  campos?: Record<string, string>;
  constructor(estado: number, mensagem: string, campos?: Record<string, string>) {
    super(mensagem);
    this.estado = estado;
    this.campos = campos;
  }
}

type Opcoes = {
  metodo?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  corpo?: unknown;
  autenticado?: boolean;
  sinal?: AbortSignal;
};

async function chamar<T>(base: string, caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const cabecalhos: Record<string, string> = { Accept: 'application/json' };
  if (opcoes.corpo !== undefined) cabecalhos['Content-Type'] = 'application/json';

  if (opcoes.autenticado !== false) {
    const u = obterAuth().currentUser;
    if (!u) throw new ErroApi(401, 'Sessão expirada. Entre novamente.');
    cabecalhos.Authorization = `Bearer ${await u.getIdToken()}`;
  }

  let resposta: Response;
  try {
    resposta = await fetch(`${base}/v1${caminho}`, {
      method: opcoes.metodo ?? 'GET',
      headers: cabecalhos,
      body: opcoes.corpo !== undefined ? JSON.stringify(opcoes.corpo) : undefined,
      credentials: 'omit',
      cache: 'no-store',
      signal: opcoes.sinal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new ErroApi(0, 'Sem ligação ao servidor. Verifique a sua internet.');
  }

  const dados = (await resposta.json().catch(() => ({}))) as {
    erro?: string;
    campos?: Record<string, string>;
  };
  if (!resposta.ok) {
    throw new ErroApi(resposta.status, dados.erro ?? 'Ocorreu um erro inesperado.', dados.campos);
  }
  return dados as T;
}

/** Worker 1 — Firebase (Perfis e Meus Erros). */
export function apiAuth<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  return chamar<T>(AUTH_BASE, caminho, opcoes);
}

/** Worker 2 — Cloudflare D1 (Filtros em cascata, Conteúdos, Exercícios e Livros). */
export function apiConteudos<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  return chamar<T>(CONTEUDOS_BASE, caminho, opcoes);
}
