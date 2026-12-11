import type { MiddlewareHandler } from 'hono';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { AppEnv, Env } from '../types';

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);
const FORMATO_JWT = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/;

export function ehAdmin(env: Env, email: string | null | undefined): boolean {
  if (!email) return false;
  const lista = (env.ADMIN_EMAILS ?? 'projectosdigitais08@gmail.com')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return lista.includes(email.trim().toLowerCase());
}

export const exigirAutenticacao: MiddlewareHandler<AppEnv> = async (c, next) => {
  const cabecalho = c.req.header('Authorization') ?? '';
  if (cabecalho.length > 4096) return c.json({ erro: 'Sessão inválida.' }, 401);
  const m = FORMATO_JWT.exec(cabecalho);
  if (!m) return c.json({ erro: 'Sessão inválida ou expirada.' }, 401);

  const projecto = c.env.FIREBASE_PROJECT_ID;
  try {
    const { payload } = await jwtVerify(m[1], JWKS, {
      issuer: `https://securetoken.google.com/${projecto}`,
      audience: projecto,
      algorithms: ['RS256'],
      clockTolerance: 30,
    });
    if (typeof payload.sub !== 'string' || !payload.sub) throw new Error('sub');
    c.set('utilizador', {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : null,
    });
  } catch {
    return c.json({ erro: 'Sessão inválida ou expirada.' }, 401);
  }
  await next();
};

export const exigirAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const u = c.get('utilizador');
  if (!u || !ehAdmin(c.env, u.email)) {
    return c.json({ erro: 'Acesso restrito a administradores.' }, 403);
  }
  await next();
};

export const exigirChaveSync: MiddlewareHandler<AppEnv> = async (c, next) => {
  const enviada = c.req.header('X-Sync-Key');
  const esperada = c.env.SYNC_SECRET;
  if (!enviada || !esperada || esperada.length < 24) {
    return c.json({ erro: 'Chave de sincronização inválida ou ausente.' }, 401);
  }
  const enc = new TextEncoder();
  const [h1, h2] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(enviada)),
    crypto.subtle.digest('SHA-256', enc.encode(esperada)),
  ]);
  const ok = (
    crypto.subtle as SubtleCrypto & { timingSafeEqual(a: BufferSource, b: BufferSource): boolean }
  ).timingSafeEqual(h1, h2);
  if (!ok) return c.json({ erro: 'Chave de sincronização inválida ou ausente.' }, 401);
  await next();
};

export const limitarTaxa =
  (tipo: 'geral' | 'sensivel'): MiddlewareHandler<AppEnv> =>
  async (c, next) => {
    const ip = c.req.header('CF-Connecting-IP') ?? 'desconhecido';
    const chave = `d1:${tipo}:${ip}`;
    const limitador = tipo === 'geral' ? c.env.RL_GERAL : c.env.RL_SENSIVEL;
    const { success } = await limitador.limit({ key: chave });
    if (!success) {
      return c.json({ erro: 'Demasiados pedidos. Aguarde um minuto.' }, 429, { 'Retry-After': '60' });
    }
    await next();
  };
