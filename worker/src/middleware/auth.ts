import type { MiddlewareHandler } from 'hono';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { AppEnv } from '../types';

// Chaves públicas oficiais do Firebase Auth (rodadas pela Google).
const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

const FORMATO_JWT = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/;

/**
 * Verifica o ID Token do Firebase em TODOS os pedidos privados.
 * Valida assinatura RS256, emissor, audiência, expiração e auth_time.
 */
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

    const sub = payload.sub;
    if (typeof sub !== 'string' || sub.length === 0 || sub.length > 128) throw new Error('sub');

    const authTime = payload.auth_time;
    if (typeof authTime !== 'number' || authTime * 1000 > Date.now() + 30_000) throw new Error('auth_time');

    const firebase = payload.firebase as { sign_in_provider?: unknown } | undefined;
    c.set('utilizador', {
      uid: sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      provedor: typeof firebase?.sign_in_provider === 'string' ? firebase.sign_in_provider : 'desconhecido',
    });
  } catch {
    return c.json({ erro: 'Sessão inválida ou expirada.' }, 401);
  }

  await next();
};
