import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import type { AppEnv, LinhaClasse } from './types';
import { exigirAutenticacao, exigirChaveSync, limitarTaxa } from './middleware/seguranca';
import { tabelaDaClasse, tituloUnidade, inteiroEntre, urlSegura } from './lib/tabelas';
import { extrairPerguntas, embaralhar } from './lib/perguntas';

const app = new Hono<AppEnv>();

async function lerJson(req: { header: (k: string) => string | undefined; json: () => Promise<unknown> }): Promise<unknown> {
  const tipo = (req.header('Content-Type') ?? '').toLowerCase();
  if (!tipo.startsWith('application/json')) return undefined;
  try {
    return await req.json();
  } catch {
    return undefined;
  }
}

// 1) Segurança
app.use(
  '*',
  secureHeaders({
    contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    strictTransportSecurity: 'max-age=63072000; includeSubDomains; preload',
    xFrameOptions: 'DENY',
    referrerPolicy: 'no-referrer',
    crossOriginResourcePolicy: 'cross-origin',
  })
);

// 2) CORS restrito
app.use('*', async (c, next) => {
  const permitidas = (c.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return cors({
    origin: (origem) => (permitidas.includes(origem) ? origem : null),
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Sync-Key'],
    maxAge: 600,
    credentials: false,
  })(c, next);
});

// 3) Métodos e tamanho de corpo
app.use('*', async (c, next) => {
  if (!['GET', 'POST', 'OPTIONS'].includes(c.req.method)) {
    return c.json({ erro: 'Método não permitido.' }, 405);
  }
  await next();
});
app.use('/v1/admin/*', bodyLimit({ maxSize: 2 * 1024 * 1024, onError: (c) => c.json({ erro: 'Lote demasiado grande.' }, 413) }));
app.use('*', async (c, next) => {
  if (c.req.path.startsWith('/v1/admin/')) return next();
  return bodyLimit({ maxSize: 32 * 1024, onError: (ctx) => ctx.json({ erro: 'Pedido demasiado grande.' }, 413) })(c, next);
});

const v1 = new Hono<AppEnv>();
v1.use('*', limitarTaxa('geral'));

v1.get('/saude', (c) => c.json({ estado: 'ok', servico: 'tic-aprende-conteudos', destino: 'd1' }));

// =====================================================================
// FILTROS EM CASCATA: Classe → Unidades → Temas → Subtemas
// =====================================================================

// GET /v1/filtros/unidades?classe=7
v1.get('/filtros/unidades', exigirAutenticacao, async (c) => {
  const classe = inteiroEntre(c.req.query('classe'), 7, 12);
  const tabela = classe ? tabelaDaClasse(classe) : null;
  if (!classe || !tabela) return c.json({ erro: 'Classe inválida (7 a 12).' }, 400);

  const { results } = await c.env.DB.prepare(
    `SELECT numero_unidade_tematica AS numero,
            MIN(trimestre) AS trimestre,
            MAX(unidade_titulo) AS titulo,
            COUNT(DISTINCT tema) AS total_temas,
            COUNT(*) AS total_subtemas
       FROM ${tabela}
      GROUP BY numero_unidade_tematica
      ORDER BY numero_unidade_tematica`
  ).all<{ numero: number; trimestre: string; titulo: string; total_temas: number; total_subtemas: number }>();

  const unidades = results.map((u) => ({
    ...u,
    titulo: tituloUnidade(classe, u.numero, u.titulo),
  }));

  c.header('Cache-Control', 'private, max-age=120');
  return c.json({ classe, unidades });
});

// GET /v1/filtros/temas?classe=7&unidades=1,2
v1.get('/filtros/temas', exigirAutenticacao, async (c) => {
  const classe = inteiroEntre(c.req.query('classe'), 7, 12);
  const tabela = classe ? tabelaDaClasse(classe) : null;
  if (!classe || !tabela) return c.json({ erro: 'Classe inválida.' }, 400);

  const unidadesParam = (c.req.query('unidades') ?? '')
    .split(',')
    .map((s) => inteiroEntre(s.trim(), 1, 20))
    .filter((n): n is number => n !== null);

  let results: { tema: string; numero_unidade_tematica: number; trimestre: string; total_subtemas: number }[];
  if (unidadesParam.length > 0) {
    const placeholders = unidadesParam.map(() => '?').join(',');
    const res = await c.env.DB.prepare(
      `SELECT tema, numero_unidade_tematica, MIN(trimestre) AS trimestre, COUNT(*) AS total_subtemas
         FROM ${tabela}
        WHERE numero_unidade_tematica IN (${placeholders})
        GROUP BY numero_unidade_tematica, tema
        ORDER BY MIN(ordem), MIN(id)`
    )
      .bind(...unidadesParam)
      .all<{ tema: string; numero_unidade_tematica: number; trimestre: string; total_subtemas: number }>();
    results = res.results;
  } else {
    const res = await c.env.DB.prepare(
      `SELECT tema, numero_unidade_tematica, MIN(trimestre) AS trimestre, COUNT(*) AS total_subtemas
         FROM ${tabela}
        GROUP BY numero_unidade_tematica, tema
        ORDER BY MIN(ordem), MIN(id)`
    ).all<{ tema: string; numero_unidade_tematica: number; trimestre: string; total_subtemas: number }>();
    results = res.results;
  }

  c.header('Cache-Control', 'private, max-age=120');
  return c.json({ classe, temas: results });
});

// POST /v1/filtros/subtemas  { classe, unidades?: number[], temas?: string[] }
const esquemaSubtemas = z
  .object({
    classe: z.coerce.number().int().min(7).max(12),
    unidades: z.array(z.number().int().min(1).max(20)).max(20).optional(),
    temas: z.array(z.string().trim().min(1).max(240)).max(50).optional(),
  })
  .strict();

v1.post('/filtros/subtemas', exigirAutenticacao, async (c) => {
  const parsed = esquemaSubtemas.safeParse(await lerJson(c.req));
  if (!parsed.success) return c.json({ erro: 'Filtros inválidos.' }, 400);

  const { classe, unidades = [], temas = [] } = parsed.data;
  const tabela = tabelaDaClasse(classe)!;

  const condicoes: string[] = [];
  const params: unknown[] = [];

  if (unidades.length > 0) {
    condicoes.push(`numero_unidade_tematica IN (${unidades.map(() => '?').join(',')})`);
    params.push(...unidades);
  }
  if (temas.length > 0) {
    condicoes.push(`tema IN (${temas.map(() => '?').join(',')})`);
    params.push(...temas);
  }

  const where = condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '';
  const { results } = await c.env.DB.prepare(
    `SELECT id, trimestre, numero_unidade_tematica, unidade_titulo, tema, subtema
       FROM ${tabela}
       ${where}
      ORDER BY ordem, id`
  )
    .bind(...params)
    .all<{ id: number; trimestre: string; numero_unidade_tematica: number; unidade_titulo: string; tema: string; subtema: string }>();

  c.header('Cache-Control', 'private, max-age=120');
  return c.json({ classe, subtemas: results });
});

// =====================================================================
// CARREGAR CONTEÚDOS E RESUMOS DOS SUBTEMAS MARCADOS
// =====================================================================
const esquemaEstudar = z
  .object({
    classe: z.coerce.number().int().min(7).max(12),
    subtemaIds: z.array(z.number().int().positive()).min(1).max(60),
  })
  .strict();

v1.post('/estudar', exigirAutenticacao, async (c) => {
  const parsed = esquemaEstudar.safeParse(await lerJson(c.req));
  if (!parsed.success) return c.json({ erro: 'Seleccione pelo menos um subtema.' }, 400);

  const { classe, subtemaIds } = parsed.data;
  const tabela = tabelaDaClasse(classe)!;
  const placeholders = subtemaIds.map(() => '?').join(',');

  const { results } = await c.env.DB.prepare(
    `SELECT * FROM ${tabela} WHERE id IN (${placeholders}) ORDER BY ordem, id`
  )
    .bind(...subtemaIds)
    .all<LinhaClasse>();

  let totalPerguntasDisponiveis = 0;
  const itens = results.map((r) => {
    const qtdPerguntas = extrairPerguntas(r).length;
    totalPerguntasDisponiveis += qtdPerguntas;
    return {
      id: r.id,
      classe: r.classe,
      disciplina: r.disciplina,
      trimestre: r.trimestre,
      numero_unidade_tematica: r.numero_unidade_tematica,
      unidade_titulo: tituloUnidade(classe, r.numero_unidade_tematica, r.unidade_titulo),
      tema: r.tema,
      subtema: r.subtema,
      conteudos: r.conteudos,
      resumo: r.resumo,
      objectivos: r.objectivos,
      sugestoes: r.sugestoes,
      total_perguntas: qtdPerguntas,
    };
  });

  c.header('Cache-Control', 'private, max-age=120');
  return c.json({ classe, itens, totalPerguntasDisponiveis });
});

// =====================================================================
// CONTAGEM EXACTA E GERADOR CURRICULAR DE EXERCÍCIOS + CORRECÇÃO
// =====================================================================
const esquemaContagemExercicios = z
  .object({
    classe: z.coerce.number().int().min(7).max(12),
    subtemaIds: z.array(z.number().int().positive()).max(60).optional(),
    unidades: z.array(z.number().int().min(1).max(20)).max(20).optional(),
    temas: z.array(z.string().trim().min(1).max(240)).max(50).optional(),
  })
  .strict();

v1.post('/exercicios/contagem', exigirAutenticacao, async (c) => {
  const parsed = esquemaContagemExercicios.safeParse(await lerJson(c.req));
  if (!parsed.success) return c.json({ erro: 'Parâmetros de filtragem inválidos.' }, 400);

  const { classe, subtemaIds = [], unidades = [], temas = [] } = parsed.data;
  const tabela = tabelaDaClasse(classe)!;

  const condicoes: string[] = [];
  const params: unknown[] = [];

  if (subtemaIds.length > 0) {
    condicoes.push(`id IN (${subtemaIds.map(() => '?').join(',')})`);
    params.push(...subtemaIds);
  } else {
    if (unidades.length > 0) {
      condicoes.push(`numero_unidade_tematica IN (${unidades.map(() => '?').join(',')})`);
      params.push(...unidades);
    }
    if (temas.length > 0) {
      condicoes.push(`tema IN (${temas.map(() => '?').join(',')})`);
      params.push(...temas);
    }
  }

  const where = condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '';
  const { results } = await c.env.DB.prepare(`SELECT * FROM ${tabela} ${where} ORDER BY ordem, id`)
    .bind(...params)
    .all<LinhaClasse>();

  const totalDisponivel = results.reduce((acc, r) => acc + extrairPerguntas(r).length, 0);
  c.header('Cache-Control', 'private, max-age=60');
  return c.json({ classe, totalSubtemas: results.length, totalDisponivel });
});

const esquemaGerarExercicio = z
  .object({
    classe: z.coerce.number().int().min(7).max(12),
    subtemaIds: z.array(z.number().int().positive()).max(60).optional(),
    unidades: z.array(z.number().int().min(1).max(20)).max(20).optional(),
    temas: z.array(z.string().trim().min(1).max(240)).max(50).optional(),
    quantidade: z.coerce.number().int().min(1).max(50),
  })
  .strict();

v1.post('/exercicios/gerar', exigirAutenticacao, limitarTaxa('sensivel'), async (c) => {
  const parsed = esquemaGerarExercicio.safeParse(await lerJson(c.req));
  if (!parsed.success) return c.json({ erro: 'Parâmetros inválidos para gerar exercícios.' }, 400);

  const { classe, subtemaIds = [], unidades = [], temas = [], quantidade } = parsed.data;
  const tabela = tabelaDaClasse(classe)!;

  const condicoes: string[] = [];
  const params: unknown[] = [];

  if (subtemaIds.length > 0) {
    condicoes.push(`id IN (${subtemaIds.map(() => '?').join(',')})`);
    params.push(...subtemaIds);
  } else {
    if (unidades.length > 0) {
      condicoes.push(`numero_unidade_tematica IN (${unidades.map(() => '?').join(',')})`);
      params.push(...unidades);
    }
    if (temas.length > 0) {
      condicoes.push(`tema IN (${temas.map(() => '?').join(',')})`);
      params.push(...temas);
    }
  }

  const where = condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '';
  const { results } = await c.env.DB.prepare(`SELECT * FROM ${tabela} ${where} ORDER BY ordem, id`)
    .bind(...params)
    .all<LinhaClasse>();

  const banco = results.flatMap(extrairPerguntas);
  if (banco.length === 0) {
    return c.json({ erro: 'Não foram encontradas perguntas para os filtros escolhidos.' }, 404);
  }

  const escolhidas = embaralhar(banco).slice(0, Math.min(quantidade, banco.length));

  // NUNCA envia respostaCorrecta nem explicacao antes de o utilizador responder!
  const perguntasPublicas = escolhidas.map((p) => ({
    chave: p.chave,
    linhaId: p.linhaId,
    numero: p.numero,
    classe: p.classe,
    trimestre: p.trimestre,
    tema: p.tema,
    subtema: p.subtema,
    tipo: p.tipo,
    enunciado: p.enunciado,
    opcoes: p.opcoes,
  }));

  c.header('Cache-Control', 'no-store');
  return c.json({
    classe,
    totalDisponivel: banco.length,
    totalGerado: perguntasPublicas.length,
    perguntas: perguntasPublicas,
  });
});

// Correcção em tempo real (1 pergunta ou várias) — devolve se acertou, resposta certa e explicação!
const esquemaCorrigir = z
  .object({
    classe: z.coerce.number().int().min(7).max(12),
    linhaId: z.coerce.number().int().positive(),
    numero: z.coerce.number().int().min(1).max(30),
    respostaEscolhida: z.string().trim().min(1).max(40),
  })
  .strict();

v1.post('/exercicios/corrigir', exigirAutenticacao, limitarTaxa('sensivel'), async (c) => {
  const parsed = esquemaCorrigir.safeParse(await lerJson(c.req));
  if (!parsed.success) return c.json({ erro: 'Resposta inválida.' }, 400);

  const { classe, linhaId, numero, respostaEscolhida } = parsed.data;
  const tabela = tabelaDaClasse(classe)!;

  const linha = await c.env.DB.prepare(`SELECT * FROM ${tabela} WHERE id = ?1`).bind(linhaId).first<LinhaClasse>();
  if (!linha) return c.json({ erro: 'Pergunta não encontrada.' }, 404);

  const pergunta = extrairPerguntas(linha).find((p) => p.numero === numero);
  if (!pergunta) return c.json({ erro: 'Pergunta não encontrada.' }, 404);

  const normEsc = respostaEscolhida.trim().toLowerCase();
  const normCert = pergunta.respostaCorrecta.trim().toLowerCase();
  const acertou = normEsc === normCert;

  const opcEscolhida = pergunta.opcoes.find((o) => o.codigo.toLowerCase() === normEsc);
  const textoEscolhida = opcEscolhida
    ? pergunta.tipo === 'vf'
      ? opcEscolhida.texto
      : `${opcEscolhida.codigo}) ${opcEscolhida.texto}`
    : respostaEscolhida;

  c.header('Cache-Control', 'no-store');
  return c.json({
    chave: pergunta.chave,
    acertou,
    respostaCorrecta: pergunta.respostaCorrecta,
    textoRespostaCorrecta: pergunta.textoRespostaCorrecta,
    textoRespostaEscolhida: textoEscolhida,
    explicacao: pergunta.explicacao,
    enunciado: pergunta.enunciado,
    tema: pergunta.tema,
    subtema: pergunta.subtema,
    trimestre: pergunta.trimestre,
    classe: pergunta.classe,
  });
});

// =====================================================================
// BIBLIOTECA (Tabela única `livros`)
// =====================================================================
v1.get('/livros', exigirAutenticacao, async (c) => {
  const q = c.req.query('classe');
  const classe = q === undefined ? null : inteiroEntre(q, 7, 12);
  if (q !== undefined && classe === null) return c.json({ erro: 'Classe inválida.' }, 400);

  const { results } = await c.env.DB.prepare(
    `SELECT id, classe, titulo, autor, descricao, capa_url, ficheiro_url
       FROM livros
      WHERE publicado = 1 AND (?1 IS NULL OR classe = ?1 OR classe IS NULL)
      ORDER BY COALESCE(classe, 0), ordem, titulo`
  )
    .bind(classe)
    .all<{
      id: number;
      classe: number | null;
      titulo: string;
      autor: string;
      descricao: string;
      capa_url: string | null;
      ficheiro_url: string | null;
    }>();

  c.header('Cache-Control', 'private, max-age=120');
  return c.json({
    livros: results.map((l) => ({
      ...l,
      capa_url: urlSegura(l.capa_url),
      ficheiro_url: urlSegura(l.ficheiro_url),
    })),
  });
});

// =====================================================================
// SINCRONIZAÇÃO SEGURA GOOGLE APPS SCRIPT → WORKER → D1 (classe_7..12)
// =====================================================================
const esquemaLinhaSync = z.object({
  disciplina: z.string().trim().min(1).max(60).default('TIC'),
  trimestre: z.string().trim().min(3).max(40),
  numero_unidade_tematica: z.coerce.number().int().min(1).max(20),
  unidade_titulo: z.string().trim().max(240).optional(),
  tema: z.string().trim().min(2).max(240),
  subtema: z.string().trim().min(2).max(280),
  conteudos: z.string().trim().min(20).max(20000),
  resumo: z.string().trim().min(10).max(4000),
  objectivos: z.string().trim().min(5).max(4000),
  perguntas: z.string().trim().min(5).max(8000),
  opcoes: z.string().trim().min(5).max(12000),
  respostas: z.string().trim().min(1).max(2000),
  explicacao: z.string().trim().min(5).max(12000),
  sugestoes: z.string().trim().max(4000).default(''),
});

const esquemaSync = z
  .object({
    classe: z.coerce.number().int().min(7).max(12),
    linhas: z.array(esquemaLinhaSync).min(1).max(150),
  })
  .strict();

v1.get('/admin/estado', limitarTaxa('sensivel'), exigirChaveSync, async (c) => {
  const classes = [];
  for (const cl of [7, 8, 9, 10, 11, 12]) {
    const tabela = tabelaDaClasse(cl)!;
    const stats = await c.env.DB.prepare(
      `SELECT COUNT(DISTINCT numero_unidade_tematica) AS unidades,
              COUNT(DISTINCT tema) AS temas,
              COUNT(*) AS subtemas
         FROM ${tabela}`
    ).first<{ unidades: number; temas: number; subtemas: number }>();
    classes.push({
      classe: cl,
      nome: `${cl}ª Classe`,
      tabela,
      unidades: stats?.unidades ?? 0,
      temas: stats?.temas ?? 0,
      subtemas: stats?.subtemas ?? 0,
    });
  }
  c.header('Cache-Control', 'no-store');
  return c.json({ estado: 'ok', classes });
});

v1.post('/admin/sincronizar-classe', limitarTaxa('sensivel'), exigirChaveSync, async (c) => {
  const parsed = esquemaSync.safeParse(await lerJson(c.req));
  if (!parsed.success) {
    return c.json(
      {
        erro: 'Dados da planilha inválidos.',
        detalhes: parsed.error.issues.slice(0, 10).map((i) => `${i.path.join('.')}: ${i.message}`),
      },
      400
    );
  }

  const { classe, linhas } = parsed.data;
  const tabela = tabelaDaClasse(classe)!;

  // Limpa apenas a tabela da classe seleccionada e grava os novos dados em lote
  await c.env.DB.prepare(`DELETE FROM ${tabela}`).run();

  const stmts = linhas.map((l, idx) =>
    c.env.DB.prepare(
      `INSERT INTO ${tabela}
        (classe, disciplina, trimestre, numero_unidade_tematica, unidade_titulo,
         tema, subtema, conteudos, resumo, objectivos,
         perguntas, opcoes, respostas, explicacao, sugestoes, ordem, actualizado_em)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, datetime('now'))`
    ).bind(
      classe,
      l.disciplina,
      l.trimestre,
      l.numero_unidade_tematica,
      tituloUnidade(classe, l.numero_unidade_tematica, l.unidade_titulo),
      l.tema,
      l.subtema,
      l.conteudos,
      l.resumo,
      l.objectivos,
      l.perguntas,
      l.opcoes,
      l.respostas,
      l.explicacao,
      l.sugestoes,
      idx + 1
    )
  );

  for (let i = 0; i < stmts.length; i += 25) {
    await c.env.DB.batch(stmts.slice(i, i + 25));
  }

  const stats = await c.env.DB.prepare(
    `SELECT COUNT(DISTINCT numero_unidade_tematica) AS unidades,
            COUNT(DISTINCT tema) AS temas,
            COUNT(*) AS subtemas
       FROM ${tabela}`
  ).first<{ unidades: number; temas: number; subtemas: number }>();

  c.header('Cache-Control', 'no-store');
  return c.json({
    ok: true,
    classe,
    tabela,
    unidades: stats?.unidades ?? 0,
    temas: stats?.temas ?? 0,
    subtemas: stats?.subtemas ?? linhas.length,
  });
});

app.route('/v1', v1);
app.notFound((c) => c.json({ erro: 'Recurso não encontrado.' }, 404));
app.onError((err, c) => {
  console.error('[conteudos-worker]', c.req.method, new URL(c.req.url).pathname, err.message);
  return c.json({ erro: 'Erro interno. Tente novamente.' }, 500);
});

export default app;
