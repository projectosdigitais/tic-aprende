import { obterAuth } from './firebase';

const AUTH_BASE = (process.env.NEXT_PUBLIC_AUTH_API_URL || '').replace(/\/+$/, '');
const CONTEUDOS_BASE = (process.env.NEXT_PUBLIC_CONTEUDOS_API_URL || '').replace(/\/+$/, '');
const BIBLIOTECA_BASE = (process.env.NEXT_PUBLIC_BIBLIOTECA_API_URL || '').replace(/\/+$/, '');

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

async function obterTokenSeguro(): Promise<string> {
  const u = obterAuth().currentUser;
  if (!u) throw new ErroApi(401, 'A sua sessão expirou. Por favor, entre novamente.');
  return u.getIdToken();
}

async function chamar<T>(base: string, caminho: string, opcoes: Opcoes = {}): Promise<T> {
  if (!base) {
    throw new ErroApi(503, 'Serviço temporariamente indisponível. Tente novamente dentro de instantes.');
  }
  const cabecalhos: Record<string, string> = { Accept: 'application/json' };
  if (opcoes.corpo !== undefined) cabecalhos['Content-Type'] = 'application/json';

  if (opcoes.autenticado !== false) {
    cabecalhos.Authorization = `Bearer ${await obterTokenSeguro()}`;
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
    throw new ErroApi(0, 'Sem ligação ao servidor. Verifique a sua ligação à internet e tente novamente.');
  }

  const dados = (await resposta.json().catch(() => ({}))) as {
    erro?: string;
    campos?: Record<string, string>;
  };
  if (!resposta.ok) {
    throw new ErroApi(resposta.status, dados.erro ?? 'Não foi possível concluir o pedido. Tente novamente.', dados.campos);
  }
  return dados as T;
}

/** Worker 1 — Firebase (Perfis, Meus Erros e Progresso 0–20). */
export function apiAuth<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  return chamar<T>(AUTH_BASE, caminho, opcoes);
}

/** Worker 2 — Cloudflare D1 (Filtros em cascata, Conteúdos e Exercícios curriculares). */
export function apiConteudos<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  return chamar<T>(CONTEUDOS_BASE, caminho, opcoes);
}

/** Worker 3 — Supabase (Biblioteca Digital de Manuais e Programas em PDF). */
export function apiBiblioteca<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  return chamar<T>(BIBLIOTECA_BASE, caminho, opcoes);
}

/** Envia formulário multipart (PDF + metadados) autenticado para o Worker da Biblioteca. */
export async function enviarFormBiblioteca<T>(caminho: string, formData: FormData): Promise<T> {
  if (!BIBLIOTECA_BASE) {
    throw new ErroApi(503, 'Serviço da Biblioteca temporariamente indisponível.');
  }
  const token = await obterTokenSeguro();
  let resposta: Response;
  try {
    resposta = await fetch(`${BIBLIOTECA_BASE}/v1${caminho}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      body: formData,
      credentials: 'omit',
      cache: 'no-store',
    });
  } catch {
    throw new ErroApi(0, 'Sem ligação ao servidor durante o envio do PDF. Verifique a internet.');
  }
  const dados = (await resposta.json().catch(() => ({}))) as { erro?: string };
  if (!resposta.ok) {
    throw new ErroApi(resposta.status, dados.erro ?? 'Não foi possível enviar o ficheiro PDF.');
  }
  return dados as T;
}

/** Obtém o PDF autenticado em Blob a partir do Worker da Biblioteca (para capa página 1, pré-visualização ou download). */
export async function obterPdfBiblioteca(
  caminho: string,
  modo: 'ver' | 'baixar' = 'ver',
  sinal?: AbortSignal
): Promise<Blob> {
  if (!BIBLIOTECA_BASE) {
    throw new ErroApi(503, 'Serviço da Biblioteca temporariamente indisponível.');
  }
  const token = await obterTokenSeguro();
  const qs = new URLSearchParams({ caminho, modo });
  let resp: Response;
  try {
    resp = await fetch(`${BIBLIOTECA_BASE}/v1/livros/ficheiro?${qs.toString()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'omit',
      signal: sinal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new ErroApi(0, 'Não foi possível transferir o PDF. Verifique a sua internet.');
  }
  if (!resp.ok) {
    const j = (await resp.json().catch(() => ({}))) as { erro?: string };
    throw new ErroApi(resp.status, j.erro ?? 'Não foi possível abrir o ficheiro PDF.');
  }
  return resp.blob();
}
