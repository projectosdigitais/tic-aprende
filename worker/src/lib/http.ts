import type { Context } from 'hono';
import type { AppEnv } from '../types';

/** Lê JSON apenas se o Content-Type for application/json. */
export async function lerJson(c: Context<AppEnv>): Promise<unknown> {
  const tipo = (c.req.header('Content-Type') ?? '').toLowerCase();
  if (!tipo.startsWith('application/json')) return undefined;
  try {
    return await c.req.json();
  } catch {
    return undefined;
  }
}

export function inteiroEntre(valor: string | undefined, min: number, max: number): number | null {
  if (!valor || !/^\d{1,9}$/.test(valor)) return null;
  const n = Number(valor);
  return n >= min && n <= max ? n : null;
}

export function slugValido(valor: string | undefined): string | null {
  return valor && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(valor) && valor.length <= 120 ? valor : null;
}

/** Só permite URLs https (evita javascript:, data:, etc.). */
export function urlSegura(valor: unknown): string | null {
  if (typeof valor !== 'string' || valor.length === 0 || valor.length > 2048) return null;
  try {
    const u = new URL(valor);
    return u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}
