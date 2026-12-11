import { SignJWT, importPKCS8 } from 'jose';
import type { Env } from '../types';

type Valor = string | number | boolean | null | Date;
export type Documento = Record<string, Valor>;

let tokenEmCache: { token: string; expira: number } | null = null;

async function obterTokenAcesso(env: Env): Promise<string> {
  const agora = Math.floor(Date.now() / 1000);
  if (tokenEmCache && tokenEmCache.expira - 120 > agora) return tokenEmCache.token;

  const chavePrivada = await importPKCS8(env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'), 'RS256');
  const assercao = await new SignJWT({ scope: 'https://www.googleapis.com/auth/datastore' })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(env.FIREBASE_CLIENT_EMAIL)
    .setSubject(env.FIREBASE_CLIENT_EMAIL)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(agora)
    .setExpirationTime(agora + 3600)
    .sign(chavePrivada);

  const resposta = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: assercao,
    }),
  });
  if (!resposta.ok) throw new Error(`OAuth Firestore ${resposta.status}`);

  const dados = (await resposta.json()) as { access_token: string; expires_in: number };
  tokenEmCache = { token: dados.access_token, expira: agora + dados.expires_in };
  return dados.access_token;
}

function base(env: Env): string {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
}

function codificar(v: Valor): Record<string, unknown> {
  if (v === null) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  return { stringValue: v };
}

function descodificar(campo: Record<string, unknown>): Valor {
  if ('stringValue' in campo) return String(campo.stringValue);
  if ('integerValue' in campo) return Number(campo.integerValue);
  if ('doubleValue' in campo) return Number(campo.doubleValue);
  if ('booleanValue' in campo) return Boolean(campo.booleanValue);
  if ('timestampValue' in campo) return String(campo.timestampValue);
  return null;
}

function paraCampos(dados: Documento): Record<string, unknown> {
  const campos: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(dados)) campos[k] = codificar(v);
  return campos;
}

function decodificarDoc(json: { name?: string; fields?: Record<string, Record<string, unknown>> }): Documento & { id: string } {
  const doc: Documento = {};
  for (const [k, v] of Object.entries(json.fields ?? {})) doc[k] = descodificar(v);
  const id = (json.name ?? '').split('/').pop() ?? '';
  return { ...doc, id };
}

function segmentoSeguro(seg: string): string {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(seg)) throw new Error('Segmento inválido');
  return encodeURIComponent(seg);
}

export async function obterDocumento(env: Env, colecao: string, id: string): Promise<Documento | null> {
  const token = await obterTokenAcesso(env);
  const r = await fetch(`${base(env)}/${colecao}/${segmentoSeguro(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Firestore GET ${r.status}`);
  const json = (await r.json()) as { fields?: Record<string, Record<string, unknown>> };
  const doc: Documento = {};
  for (const [k, v] of Object.entries(json.fields ?? {})) doc[k] = descodificar(v);
  return doc;
}

export async function criarDocumento(env: Env, colecao: string, id: string, dados: Documento): Promise<'criado' | 'existe'> {
  const token = await obterTokenAcesso(env);
  const r = await fetch(`${base(env)}/${colecao}?documentId=${segmentoSeguro(id)}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: paraCampos(dados) }),
  });
  if (r.status === 409) return 'existe';
  if (!r.ok) throw new Error(`Firestore CREATE ${r.status}`);
  return 'criado';
}

export async function actualizarDocumento(env: Env, colecao: string, id: string, dados: Documento): Promise<void> {
  const token = await obterTokenAcesso(env);
  const mascara = Object.keys(dados)
    .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join('&');
  const r = await fetch(`${base(env)}/${colecao}/${segmentoSeguro(id)}?currentDocument.exists=true&${mascara}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: paraCampos(dados) }),
  });
  if (!r.ok) throw new Error(`Firestore PATCH ${r.status}`);
}

export async function gravarSubdocumento(
  env: Env,
  colecaoPai: string,
  idPai: string,
  subcolecao: string,
  idSub: string,
  dados: Documento
): Promise<void> {
  const token = await obterTokenAcesso(env);
  const url = `${base(env)}/${colecaoPai}/${segmentoSeguro(idPai)}/${subcolecao}/${segmentoSeguro(idSub)}`;
  const r = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: paraCampos(dados) }),
  });
  if (!r.ok) throw new Error(`Firestore UPSERT SUB ${r.status}`);
}

export async function listarSubcolecao(
  env: Env,
  colecaoPai: string,
  idPai: string,
  subcolecao: string
): Promise<(Documento & { id: string })[]> {
  const token = await obterTokenAcesso(env);
  const url = `${base(env)}/${colecaoPai}/${segmentoSeguro(idPai)}/${subcolecao}?pageSize=100`;
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (r.status === 404) return [];
  if (!r.ok) throw new Error(`Firestore LIST SUB ${r.status}`);
  const json = (await r.json()) as { documents?: { name?: string; fields?: Record<string, Record<string, unknown>> }[] };
  return (json.documents ?? []).map(decodificarDoc);
}

export async function apagarSubdocumento(
  env: Env,
  colecaoPai: string,
  idPai: string,
  subcolecao: string,
  idSub: string
): Promise<void> {
  const token = await obterTokenAcesso(env);
  const url = `${base(env)}/${colecaoPai}/${segmentoSeguro(idPai)}/${subcolecao}/${segmentoSeguro(idSub)}`;
  const r = await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
  if (r.status === 404) return;
  if (!r.ok) throw new Error(`Firestore DELETE SUB ${r.status}`);
}

export async function listarColecao(
  env: Env,
  colecao: string,
  limiteMax = 500
): Promise<(Documento & { id: string })[]> {
  const token = await obterTokenAcesso(env);
  const todos: (Documento & { id: string })[] = [];
  let pageToken: string | undefined;

  while (todos.length < limiteMax) {
    const qs = new URLSearchParams({ pageSize: '100' });
    if (pageToken) qs.set('pageToken', pageToken);
    const r = await fetch(`${base(env)}/${colecao}?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (r.status === 404) return [];
    if (!r.ok) throw new Error(`Firestore LIST ${r.status}`);
    const json = (await r.json()) as {
      documents?: { name?: string; fields?: Record<string, Record<string, unknown>> }[];
      nextPageToken?: string;
    };
    for (const d of json.documents ?? []) {
      todos.push(decodificarDoc(d));
    }
    if (!json.nextPageToken) break;
    pageToken = json.nextPageToken;
  }
  return todos;
}

export async function apagarDocumento(env: Env, colecao: string, id: string): Promise<void> {
  const token = await obterTokenAcesso(env);
  const r = await fetch(`${base(env)}/${colecao}/${segmentoSeguro(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (r.status === 404) return;
  if (!r.ok) throw new Error(`Firestore DELETE ${r.status}`);
}
