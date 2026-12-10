import { obterAuth } from './firebase';

const BASE = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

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
  metodo?: 'GET' | 'POST' | 'PATCH';
  corpo?: unknown;
  /** false = rota pública (não envia token) */
  autenticado?: boolean;
  sinal?: AbortSignal;
};

/** Cliente único da API (Cloudflare Worker). Toda a lógica de negócio vive no Worker. */
export async function api<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const cabecalhos: Record<string, string> = { Accept: 'application/json' };
  if (opcoes.corpo !== undefined) cabecalhos['Content-Type'] = 'application/json';

  if (opcoes.autenticado !== false) {
    const u = obterAuth().currentUser;
    if (!u) throw new ErroApi(401, 'Sessão expirada. Entre novamente.');
    cabecalhos.Authorization = `Bearer ${await u.getIdToken()}`;
  }

  let resposta: Response;
  try {
    resposta = await fetch(`${BASE}/v1${caminho}`, {
      method: opcoes.metodo ?? 'GET',
      headers: cabecalhos,
      body: opcoes.corpo !== undefined ? JSON.stringify(opcoes.corpo) : undefined,
      credentials: 'omit',
      cache: 'no-store',
      signal: opcoes.sinal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new ErroApi(0, 'Sem ligação ao servidor. Verifique a internet.');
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
