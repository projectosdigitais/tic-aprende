import { Hono } from 'hono';
import type { AppEnv } from '../types';
import { slugValido } from '../lib/http';

/** Rotas públicas (sem login): configurações do site, contactos e páginas institucionais. */
const publico = new Hono<AppEnv>();

// GET /v1/config — textos do site + contactos (WhatsApp, Email, SMS)
publico.get('/config', async (c) => {
  const [cfg, contactos] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT chave, valor FROM configuracoes'),
    c.env.DB.prepare('SELECT tipo, valor, rotulo FROM contactos WHERE activo = 1 ORDER BY ordem, id'),
  ]);

  const configuracoes: Record<string, string> = {};
  for (const linha of cfg.results as { chave: string; valor: string }[]) configuracoes[linha.chave] = linha.valor;

  c.header('Cache-Control', 'public, max-age=300');
  return c.json({ configuracoes, contactos: contactos.results });
});

// GET /v1/paginas/:slug — sobre, termos, doar, ...
publico.get('/paginas/:slug', async (c) => {
  const slug = slugValido(c.req.param('slug'));
  if (!slug) return c.json({ erro: 'Página inválida.' }, 400);

  const pagina = await c.env.DB.prepare(
    'SELECT slug, titulo, conteudo, actualizado_em FROM paginas WHERE slug = ?1'
  )
    .bind(slug)
    .first();

  if (!pagina) return c.json({ erro: 'Página não encontrada.' }, 404);
  c.header('Cache-Control', 'public, max-age=300');
  return c.json({ pagina });
});

export default publico;
