import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../types';

/**
 * Limitação de taxa (anti brute-force / anti-abuso).
 * - "geral": chave por IP.
 * - "sensivel": chave por utilizador autenticado (ou IP se ainda não houver sessão).
 */
export const limitarTaxa =
  (tipo: 'geral' | 'sensivel'): MiddlewareHandler<AppEnv> =>
  async (c, next) => {
    const ip = c.req.header('CF-Connecting-IP') ?? 'desconhecido';
    const uid = tipo === 'sensivel' ? c.get('utilizador')?.uid : undefined;
    const chave = `${tipo}:${uid ?? ip}`;
    const limitador = tipo === 'geral' ? c.env.RL_GERAL : c.env.RL_SENSIVEL;

    const { success } = await limitador.limit({ key: chave });
    if (!success) {
      return c.json(
        { erro: 'Demasiados pedidos. Aguarde um minuto e tente novamente.' },
        429,
        { 'Retry-After': '60' }
      );
    }
    await next();
  };
