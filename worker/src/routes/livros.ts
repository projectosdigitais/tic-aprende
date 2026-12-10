import { Hono } from 'hono';
import type { AppEnv } from '../types';
import { exigirAutenticacao } from '../middleware/auth';
import { inteiroEntre, urlSegura } from '../lib/http';

const livros = new Hono<AppEnv>();

type LinhaLivro = {
  id: number;
  classe: number | null;
  titulo: string;
  autor: string;
  descricao: string;
  capa_url: string | null;
  ficheiro_url: string | null;
};

// GET /v1/livros            → todos os livros
// GET /v1/livros?classe=10  → livros da 10ª classe + livros gerais
livros.get('/', exigirAutenticacao, async (c) => {
  const q = c.req.query('classe');
  const classe = q === undefined ? null : inteiroEntre(q, 7, 12);
  if (q !== undefined && classe === null) return c.json({ erro: 'Classe inválida.' }, 400);

  const { results } = await c.env.DB.prepare(
    `SELECT id, classe_id AS classe, titulo, autor, descricao, capa_url, ficheiro_url
       FROM livros
      WHERE publicado = 1 AND (?1 IS NULL OR classe_id = ?1 OR classe_id IS NULL)
      ORDER BY COALESCE(classe_id, 0), ordem, titulo`
  )
    .bind(classe)
    .all<LinhaLivro>();

  const lista = results.map((l) => ({
    ...l,
    capa_url: urlSegura(l.capa_url),
    ficheiro_url: urlSegura(l.ficheiro_url),
  }));

  c.header('Cache-Control', 'private, max-age=120');
  return c.json({ livros: lista });
});

export default livros;
