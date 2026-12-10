import { Hono } from 'hono';
import type { AppEnv } from '../types';
import { exigirAutenticacao } from '../middleware/auth';
import { limitarTaxa } from '../middleware/rateLimit';
import { inteiroEntre, lerJson } from '../lib/http';
import { esquemaRespostas } from '../lib/validacao';

/**
 * Exercícios. As respostas correctas NUNCA são enviadas ao browser:
 * a correcção é feita aqui no Worker.
 */
const exercicios = new Hono<AppEnv>();

// GET /v1/exercicios?classe=10
exercicios.get('/', exigirAutenticacao, async (c) => {
  const classe = inteiroEntre(c.req.query('classe'), 7, 12);
  if (classe === null) return c.json({ erro: 'Indique uma classe entre 7 e 12.' }, 400);

  const { results } = await c.env.DB.prepare(
    `SELECT e.id, e.titulo, e.descricao, e.dificuldade, e.classe_id AS classe, e.trimestre,
            (SELECT COUNT(*) FROM perguntas p WHERE p.exercicio_id = e.id) AS total_perguntas
       FROM exercicios e
      WHERE e.classe_id = ?1 AND e.publicado = 1
      ORDER BY e.ordem, e.id`
  )
    .bind(classe)
    .all();

  c.header('Cache-Control', 'private, max-age=120');
  return c.json({ exercicios: results });
});

// GET /v1/exercicios/:id — perguntas e opções (sem indicar a correcta)
exercicios.get('/:id', exigirAutenticacao, async (c) => {
  const id = inteiroEntre(c.req.param('id'), 1, 2_000_000_000);
  if (id === null) return c.json({ erro: 'Exercício inválido.' }, 400);

  const [ex, perguntas, opcoes] = await c.env.DB.batch([
    c.env.DB.prepare(
      'SELECT id, titulo, descricao, dificuldade, classe_id AS classe, trimestre FROM exercicios WHERE id = ?1 AND publicado = 1'
    ).bind(id),
    c.env.DB.prepare('SELECT id, enunciado, tipo FROM perguntas WHERE exercicio_id = ?1 ORDER BY ordem, id').bind(id),
    c.env.DB.prepare(
      `SELECT o.id, o.pergunta_id, o.texto
         FROM opcoes o JOIN perguntas p ON p.id = o.pergunta_id
        WHERE p.exercicio_id = ?1
        ORDER BY o.ordem, o.id`
    ).bind(id),
  ]);

  const exercicio = ex.results[0];
  if (!exercicio) return c.json({ erro: 'Exercício não encontrado.' }, 404);

  const lista = (perguntas.results as { id: number; enunciado: string }[]).map((p) => ({
    ...p,
    opcoes: (opcoes.results as { id: number; pergunta_id: number; texto: string }[])
      .filter((o) => o.pergunta_id === p.id)
      .map(({ id: oid, texto }) => ({ id: oid, texto })),
  }));

  c.header('Cache-Control', 'private, max-age=120');
  return c.json({ exercicio, perguntas: lista });
});

// POST /v1/exercicios/:id/verificar  { respostas: { "<perguntaId>": <opcaoId> } }
exercicios.post('/:id/verificar', exigirAutenticacao, limitarTaxa('sensivel'), async (c) => {
  const id = inteiroEntre(c.req.param('id'), 1, 2_000_000_000);
  if (id === null) return c.json({ erro: 'Exercício inválido.' }, 400);

  const resultado = esquemaRespostas.safeParse(await lerJson(c));
  if (!resultado.success) return c.json({ erro: 'Respostas inválidas.' }, 400);
  const respostas = resultado.data.respostas;

  const { results } = await c.env.DB.prepare(
    `SELECT p.id AS pergunta_id, p.explicacao, o.id AS correcta
       FROM perguntas p
       JOIN exercicios e ON e.id = p.exercicio_id AND e.publicado = 1
       LEFT JOIN opcoes o ON o.pergunta_id = p.id AND o.correta = 1
      WHERE p.exercicio_id = ?1
      ORDER BY p.ordem, p.id`
  )
    .bind(id)
    .all<{ pergunta_id: number; explicacao: string | null; correcta: number | null }>();

  if (results.length === 0) return c.json({ erro: 'Exercício não encontrado.' }, 404);

  const correccao = results.map((r) => {
    const escolhida = respostas[String(r.pergunta_id)] ?? null;
    return {
      perguntaId: r.pergunta_id,
      escolhida,
      correcta: r.correcta,
      acertou: escolhida !== null && escolhida === r.correcta,
      explicacao: r.explicacao ?? '',
    };
  });

  const acertos = correccao.filter((x) => x.acertou).length;
  c.header('Cache-Control', 'no-store');
  return c.json({
    total: correccao.length,
    acertos,
    percentagem: Math.round((acertos / correccao.length) * 100),
    correccao,
  });
});

export default exercicios;
