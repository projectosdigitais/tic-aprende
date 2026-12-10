import { Hono } from 'hono';
import type { AppEnv } from '../types';
import { exigirAutenticacao } from '../middleware/auth';
import { inteiroEntre, slugValido } from '../lib/http';

/**
 * Conteúdos do manual (classes, unidades e lições) — todos vindos do D1.
 * Todas as consultas usam prepared statements com bind() (anti SQL injection).
 */
const conteudos = new Hono<AppEnv>();

// GET /v1/classes
conteudos.get('/classes', exigirAutenticacao, async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT c.id, c.nome, c.descricao,
            (SELECT COUNT(*) FROM licoes l JOIN unidades u ON u.id = l.unidade_id
              WHERE u.classe_id = c.id AND l.publicado = 1) AS total_licoes
       FROM classes c
      ORDER BY c.ordem, c.id`
  ).all();
  c.header('Cache-Control', 'private, max-age=120');
  return c.json({ classes: results });
});

// GET /v1/classes/:id/unidades — unidades com a lista de lições
conteudos.get('/classes/:id/unidades', exigirAutenticacao, async (c) => {
  const id = inteiroEntre(c.req.param('id'), 7, 12);
  if (id === null) return c.json({ erro: 'Classe inválida.' }, 400);

  const [classe, unidades, licoes] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT id, nome, descricao FROM classes WHERE id = ?1').bind(id),
    c.env.DB.prepare(
      'SELECT id, titulo, descricao, trimestre, numero FROM unidades WHERE classe_id = ?1 ORDER BY ordem, id'
    ).bind(id),
    c.env.DB.prepare(
      `SELECT l.id, l.unidade_id, l.slug, l.titulo, l.tema, l.subtema, l.resumo, l.duracao_min
         FROM licoes l JOIN unidades u ON u.id = l.unidade_id
        WHERE u.classe_id = ?1 AND l.publicado = 1
        ORDER BY u.ordem, l.ordem, l.id`
    ).bind(id),
  ]);

  const infoClasse = classe.results[0];
  if (!infoClasse) return c.json({ erro: 'Classe não encontrada.' }, 404);

  const lista = (unidades.results as { id: number; titulo: string; descricao: string; trimestre?: string; numero?: number }[]).map((u) => ({
    ...u,
    licoes: (licoes.results as { unidade_id: number }[]).filter((l) => l.unidade_id === u.id),
  }));

  c.header('Cache-Control', 'private, max-age=120');
  return c.json({ classe: infoClasse, unidades: lista });
});

// GET /v1/licoes/:slug — conteúdo completo de uma lição
conteudos.get('/licoes/:slug', exigirAutenticacao, async (c) => {
  const slug = slugValido(c.req.param('slug'));
  if (!slug) return c.json({ erro: 'Lição inválida.' }, 400);

  const licao = await c.env.DB.prepare(
    `SELECT l.id, l.slug, l.titulo, l.resumo, l.conteudo, l.duracao_min, l.actualizado_em,
            l.disciplina, l.trimestre, l.tema, l.subtema, l.objectivos, l.sugestoes,
            u.titulo AS unidade, u.numero AS unidade_numero, u.classe_id AS classe
       FROM licoes l JOIN unidades u ON u.id = l.unidade_id
      WHERE l.slug = ?1 AND l.publicado = 1`
  )
    .bind(slug)
    .first<{ classe: number; slug: string }>();

  if (!licao) return c.json({ erro: 'Lição não encontrada.' }, 404);

  const { results: sequencia } = await c.env.DB.prepare(
    `SELECT l.slug, l.titulo
       FROM licoes l JOIN unidades u ON u.id = l.unidade_id
      WHERE u.classe_id = ?1 AND l.publicado = 1
      ORDER BY u.ordem, l.ordem, l.id`
  )
    .bind(licao.classe)
    .all<{ slug: string; titulo: string }>();

  const i = sequencia.findIndex((s) => s.slug === licao.slug);
  c.header('Cache-Control', 'private, max-age=120');
  return c.json({
    licao,
    anterior: i > 0 ? sequencia[i - 1] : null,
    seguinte: i >= 0 && i < sequencia.length - 1 ? sequencia[i + 1] : null,
  });
});

export default conteudos;
