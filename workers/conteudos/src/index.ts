import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import type { AppEnv, Env, LinhaClasse } from './types';
import { exigirAdmin, exigirAutenticacao, exigirChaveSync, limitarTaxa } from './middleware/seguranca';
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

function limparLinhaUnica(s: string): string {
  return s.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
}

function validarObjectivosInfinitivo(texto: string): string | null {
  const linhas = texto
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
  if (linhas.length === 0) return 'Indique pelo menos um objectivo de aprendizagem.';
  for (const obj of linhas) {
    const primeira = (obj.split(/\s+/)[0] ?? '').toLowerCase().replace(/[^a-zà-ú-]/g, '');
    if (!/(ar|er|ir|or)(-se)?$/.test(primeira)) {
      return `Cada objectivo deve começar por verbo no infinitivo (verifique: "${primeira || obj.slice(0, 20)}").`;
    }
  }
  return null;
}

const esquemaPerguntaEstruturada = z
  .object({
    tipo: z.enum(['multipla', 'vf']),
    enunciado: z.string().trim().min(6, 'Enunciado demasiado curto.').max(600),
    opcoes: z.array(z.string().trim().min(1).max(260)).max(4).optional(),
    respostaCorrecta: z.string().trim().min(1).max(20),
    explicacao: z.string().trim().min(6, 'Explicação obrigatória.').max(900),
  })
  .superRefine((p, ctx) => {
    if (p.tipo === 'multipla') {
      if (!p.opcoes || p.opcoes.length !== 4 || p.opcoes.some((o) => !o.trim())) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Múltipla escolha exige 4 opções preenchidas (A, B, C e D).' });
      }
      if (!/^[A-D]$/.test(p.respostaCorrecta.toUpperCase())) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'A resposta correcta deve ser A, B, C ou D.' });
      }
    } else if (!/^(Verdadeiro|Falso)$/i.test(p.respostaCorrecta)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'A resposta de V/F deve ser Verdadeiro ou Falso.' });
    }
  });

const esquemaSubtemaAdmin = z
  .object({
    disciplina: z.string().trim().min(1).max(60).default('TIC'),
    trimestre: z.enum(['1º Trimestre', '2º Trimestre', '3º Trimestre']),
    numero_unidade_tematica: z.coerce.number().int().min(1).max(20),
    unidade_titulo: z.string().trim().min(3, 'Título da unidade obrigatório.').max(240),
    tema: z.string().trim().min(2, 'Tema obrigatório.').max(240),
    subtema: z.string().trim().min(2, 'Subtema obrigatório.').max(280),
    conteudos: z.string().trim().min(40, 'O conteúdo didáctico deve ter pelo menos 40 caracteres.').max(30000),
    resumo: z.string().trim().min(20, 'O resumo deve ter pelo menos 20 caracteres.').max(5000),
    objectivos: z.string().trim().min(10, 'Os objectivos são obrigatórios.').max(4000),
    sugestoes: z.string().trim().min(10, 'As sugestões pedagógicas são obrigatórias.').max(4000),
    perguntasLista: z
      .array(esquemaPerguntaEstruturada)
      .min(3, 'Cada subtema deve ter no mínimo 3 perguntas completas.')
      .max(25, 'Máximo de 25 perguntas por subtema.'),
  })
  .strict();

function serializarPerguntas(lista: z.infer<typeof esquemaPerguntaEstruturada>[]) {
  const letras = ['A', 'B', 'C', 'D'];
  const pLinhas: string[] = [];
  const oLinhas: string[] = [];
  const rLinhas: string[] = [];
  const eLinhas: string[] = [];

  lista.forEach((q, idx) => {
    const n = idx + 1;
    const enun = limparLinhaUnica(q.enunciado).replace(/^\(V\/F\)\s*/i, '');
    if (q.tipo === 'vf') {
      const resp = q.respostaCorrecta.toLowerCase().startsWith('v') ? 'Verdadeiro' : 'Falso';
      pLinhas.push(`${n}. (V/F) ${enun}`);
      oLinhas.push(`${n}. Verdadeiro | Falso`);
      rLinhas.push(`${n}. ${resp}`);
    } else {
      const opcs = (q.opcoes ?? []).slice(0, 4).map((txt, i) => `${letras[i]}) ${limparLinhaUnica(txt)}`);
      pLinhas.push(`${n}. ${enun}`);
      oLinhas.push(`${n}. ${opcs.join(' | ')}`);
      rLinhas.push(`${n}. ${q.respostaCorrecta.toUpperCase()}`);
    }
    eLinhas.push(`${n}. ${limparLinhaUnica(q.explicacao)}`);
  });

  return {
    perguntas: pLinhas.join('\n'),
    opcoes: oLinhas.join('\n'),
    respostas: rLinhas.join('\n'),
    explicacao: eLinhas.join('\n'),
  };
}

/** Envia a tabela classe_X do D1 para o Web App do Google Apps Script (backup automático D1 → Planilha). */
async function backupD1ParaPlanilha(
  env: Env,
  classe: number
): Promise<{ enviado: boolean; motivo?: string; totalLinhas?: number }> {
  const webhook = (env.SHEETS_WEBHOOK_URL ?? '').trim();
  const chave = (env.SYNC_SECRET ?? '').trim();
  if (!webhook || !webhook.startsWith('https://')) {
    return { enviado: false, motivo: 'Webhook da planilha não configurado no Worker.' };
  }
  if (!chave) {
    return { enviado: false, motivo: 'SYNC_SECRET ausente no Worker.' };
  }

  const tabela = tabelaDaClasse(classe);
  if (!tabela) return { enviado: false, motivo: 'Classe inválida.' };

  const { results } = await env.DB.prepare(`SELECT * FROM ${tabela} ORDER BY ordem, id`).all<LinhaClasse>();
  const linhas = results.map((r) => ({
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
    perguntas: r.perguntas,
    opcoes: r.opcoes,
    respostas: r.respostas,
    explicacao: r.explicacao,
    sugestoes: r.sugestoes,
  }));

  try {
    const resp = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'follow',
      body: JSON.stringify({ acao: 'backup_d1_para_planilha', chave, classe, linhas }),
    });
    if (!resp.ok) return { enviado: false, motivo: `Planilha respondeu HTTP ${resp.status}.` };
    return { enviado: true, totalLinhas: linhas.length };
  } catch (e) {
    return { enviado: false, motivo: e instanceof Error ? e.message : 'Falha de rede ao contactar planilha.' };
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
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Sync-Key'],
    maxAge: 600,
    credentials: false,
  })(c, next);
});

// 3) Métodos e tamanho de corpo
app.use('*', async (c, next) => {
  if (!['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'].includes(c.req.method)) {
    return c.json({ erro: 'Método não permitido.' }, 405);
  }
  await next();
});
app.use('/v1/admin/*', bodyLimit({ maxSize: 4 * 1024 * 1024, onError: (c) => c.json({ erro: 'Lote demasiado grande.' }, 413) }));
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
// CONTEÚDOS E RESUMOS DOS SUBTEMAS MARCADOS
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
    return c.json({ erro: 'Não foram encontradas questões para os filtros escolhidos.' }, 404);
  }

  const escolhidas = embaralhar(banco).slice(0, Math.min(quantidade, banco.length));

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

const esquemaCorrigir = z
  .object({
    classe: z.coerce.number().int().min(7).max(12),
    linhaId: z.coerce.number().int().positive(),
    numero: z.coerce.number().int().min(1).max(40),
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
// BIBLIOTECA LEGADA NO D1 (mantida por compatibilidade)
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
// ADMIN D1 — GESTÃO COMPLETA DE CONTEÚDOS + BACKUP BIDIRECCIONAL SHEETS
// =====================================================================
v1.get('/admin/d1/resumo', exigirAutenticacao, exigirAdmin, async (c) => {
  const classes = [];
  let totalSubtemasGeral = 0;
  let totalPerguntasGeral = 0;

  for (const cl of [7, 8, 9, 10, 11, 12]) {
    const tabela = tabelaDaClasse(cl)!;
    const { results } = await c.env.DB.prepare(`SELECT * FROM ${tabela} ORDER BY ordem, id`).all<LinhaClasse>();
    const unidadesMap = new Map<number, { numero: number; trimestre: string; titulo: string; subtemas: number; perguntas: number }>();
    const temasSet = new Set<string>();
    let totalPerguntas = 0;

    for (const r of results) {
      temasSet.add(r.tema);
      const qtdP = extrairPerguntas(r).length;
      totalPerguntas += qtdP;
      const u = unidadesMap.get(r.numero_unidade_tematica) ?? {
        numero: r.numero_unidade_tematica,
        trimestre: r.trimestre,
        titulo: tituloUnidade(cl, r.numero_unidade_tematica, r.unidade_titulo),
        subtemas: 0,
        perguntas: 0,
      };
      u.subtemas += 1;
      u.perguntas += qtdP;
      unidadesMap.set(r.numero_unidade_tematica, u);
    }

    totalSubtemasGeral += results.length;
    totalPerguntasGeral += totalPerguntas;

    classes.push({
      classe: cl,
      nome: `${cl}ª Classe`,
      tabela,
      unidades: unidadesMap.size,
      temas: temasSet.size,
      subtemas: results.length,
      perguntas: totalPerguntas,
      listaUnidades: Array.from(unidadesMap.values()).sort((a, b) => a.numero - b.numero),
    });
  }

  c.header('Cache-Control', 'no-store');
  return c.json({
    totalSubtemasGeral,
    totalPerguntasGeral,
    planilhaWebhookConfigurado: Boolean((c.env.SHEETS_WEBHOOK_URL ?? '').trim().startsWith('https://')),
    classes,
  });
});

v1.get('/admin/d1/classe/:classe', exigirAutenticacao, exigirAdmin, async (c) => {
  const classe = inteiroEntre(c.req.param('classe'), 7, 12);
  const tabela = classe ? tabelaDaClasse(classe) : null;
  if (!classe || !tabela) return c.json({ erro: 'Classe inválida (7 a 12).' }, 400);

  const { results } = await c.env.DB.prepare(`SELECT * FROM ${tabela} ORDER BY ordem, id`).all<LinhaClasse>();
  const itens = results.map((r) => {
    const estruturadas = extrairPerguntas(r).map((p) => ({
      tipo: p.tipo,
      enunciado: p.enunciado,
      opcoes: p.tipo === 'multipla' ? p.opcoes.map((o) => o.texto) : ['Verdadeiro', 'Falso'],
      respostaCorrecta: p.respostaCorrecta,
      explicacao: p.explicacao,
    }));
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
      ordem: r.ordem,
      total_perguntas: estruturadas.length,
      perguntasLista: estruturadas,
    };
  });

  c.header('Cache-Control', 'no-store');
  return c.json({ classe, tabela, total: itens.length, itens });
});

v1.post('/admin/d1/classe/:classe/subtema', exigirAutenticacao, exigirAdmin, limitarTaxa('sensivel'), async (c) => {
  const classe = inteiroEntre(c.req.param('classe'), 7, 12);
  const tabela = classe ? tabelaDaClasse(classe) : null;
  if (!classe || !tabela) return c.json({ erro: 'Classe inválida (7 a 12).' }, 400);

  const parsed = esquemaSubtemaAdmin.safeParse(await lerJson(c.req));
  if (!parsed.success) {
    return c.json(
      {
        erro: parsed.error.issues[0]?.message ?? 'Verifique todos os campos obrigatórios.',
        detalhes: parsed.error.issues.slice(0, 8).map((i) => `${i.path.join('.')}: ${i.message}`),
      },
      400
    );
  }

  const d = parsed.data;
  const errObj = validarObjectivosInfinitivo(d.objectivos);
  if (errObj) return c.json({ erro: errObj }, 400);

  const ser = serializarPerguntas(d.perguntasLista);
  const maxOrdem = await c.env.DB.prepare(`SELECT COALESCE(MAX(ordem), 0) AS m FROM ${tabela}`).first<{ m: number }>();
  const novaOrdem = (maxOrdem?.m ?? 0) + 1;

  const res = await c.env.DB.prepare(
    `INSERT INTO ${tabela}
      (classe, disciplina, trimestre, numero_unidade_tematica, unidade_titulo,
       tema, subtema, conteudos, resumo, objectivos,
       perguntas, opcoes, respostas, explicacao, sugestoes, ordem, actualizado_em)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, datetime('now'))`
  )
    .bind(
      classe,
      d.disciplina,
      d.trimestre,
      d.numero_unidade_tematica,
      d.unidade_titulo,
      d.tema,
      d.subtema,
      d.conteudos,
      d.resumo,
      d.objectivos,
      ser.perguntas,
      ser.opcoes,
      ser.respostas,
      ser.explicacao,
      d.sugestoes,
      novaOrdem
    )
    .run();

  const backupPlanilha = await backupD1ParaPlanilha(c.env, classe);

  return c.json(
    {
      ok: true,
      id: res.meta.last_row_id,
      classe,
      totalPerguntas: d.perguntasLista.length,
      backupPlanilha,
    },
    201
  );
});

v1.patch('/admin/d1/classe/:classe/subtema/:id', exigirAutenticacao, exigirAdmin, limitarTaxa('sensivel'), async (c) => {
  const classe = inteiroEntre(c.req.param('classe'), 7, 12);
  const id = inteiroEntre(c.req.param('id'), 1, 999999);
  const tabela = classe ? tabelaDaClasse(classe) : null;
  if (!classe || !tabela || !id) return c.json({ erro: 'Classe ou identificador inválido.' }, 400);

  const parsed = esquemaSubtemaAdmin.safeParse(await lerJson(c.req));
  if (!parsed.success) {
    return c.json(
      {
        erro: parsed.error.issues[0]?.message ?? 'Verifique todos os campos obrigatórios.',
        detalhes: parsed.error.issues.slice(0, 8).map((i) => `${i.path.join('.')}: ${i.message}`),
      },
      400
    );
  }

  const d = parsed.data;
  const errObj = validarObjectivosInfinitivo(d.objectivos);
  if (errObj) return c.json({ erro: errObj }, 400);

  const ser = serializarPerguntas(d.perguntasLista);
  const res = await c.env.DB.prepare(
    `UPDATE ${tabela}
        SET disciplina = ?1,
            trimestre = ?2,
            numero_unidade_tematica = ?3,
            unidade_titulo = ?4,
            tema = ?5,
            subtema = ?6,
            conteudos = ?7,
            resumo = ?8,
            objectivos = ?9,
            perguntas = ?10,
            opcoes = ?11,
            respostas = ?12,
            explicacao = ?13,
            sugestoes = ?14,
            actualizado_em = datetime('now')
      WHERE id = ?15`
  )
    .bind(
      d.disciplina,
      d.trimestre,
      d.numero_unidade_tematica,
      d.unidade_titulo,
      d.tema,
      d.subtema,
      d.conteudos,
      d.resumo,
      d.objectivos,
      ser.perguntas,
      ser.opcoes,
      ser.respostas,
      ser.explicacao,
      d.sugestoes,
      id
    )
    .run();

  if (!res.meta.changes) return c.json({ erro: 'Subtema não encontrado nesta classe.' }, 404);

  const backupPlanilha = await backupD1ParaPlanilha(c.env, classe);
  return c.json({ ok: true, id, classe, totalPerguntas: d.perguntasLista.length, backupPlanilha });
});

v1.delete('/admin/d1/classe/:classe/subtema/:id', exigirAutenticacao, exigirAdmin, limitarTaxa('sensivel'), async (c) => {
  const classe = inteiroEntre(c.req.param('classe'), 7, 12);
  const id = inteiroEntre(c.req.param('id'), 1, 999999);
  const tabela = classe ? tabelaDaClasse(classe) : null;
  if (!classe || !tabela || !id) return c.json({ erro: 'Classe ou identificador inválido.' }, 400);

  await c.env.DB.prepare(`DELETE FROM ${tabela} WHERE id = ?1`).bind(id).run();
  const backupPlanilha = await backupD1ParaPlanilha(c.env, classe);
  return c.json({ ok: true, id, classe, backupPlanilha });
});

const esquemaSyncManual = z
  .object({
    direcao: z.enum(['d1_para_planilha', 'planilha_para_d1']),
    classe: z.union([z.literal('todas'), z.coerce.number().int().min(7).max(12)]),
  })
  .strict();

v1.post('/admin/d1/sincronizar-planilha', exigirAutenticacao, exigirAdmin, limitarTaxa('sensivel'), async (c) => {
  const parsed = esquemaSyncManual.safeParse(await lerJson(c.req));
  if (!parsed.success) return c.json({ erro: 'Parâmetros de sincronização inválidos.' }, 400);

  const webhook = (c.env.SHEETS_WEBHOOK_URL ?? '').trim();
  const chave = (c.env.SYNC_SECRET ?? '').trim();
  if (!webhook || !webhook.startsWith('https://')) {
    return c.json(
      { erro: 'Configure a variável secreta SHEETS_WEBHOOK_URL (Web App do Google Apps Script) no Worker de Conteúdos.' },
      503
    );
  }

  const listaClasses = parsed.data.classe === 'todas' ? [7, 8, 9, 10, 11, 12] : [parsed.data.classe];
  const resultados = [];

  for (const cl of listaClasses) {
    if (parsed.data.direcao === 'd1_para_planilha') {
      const r = await backupD1ParaPlanilha(c.env, cl);
      resultados.push({ classe: cl, ...r });
    } else {
      // Pede ao GAS para ler e validar a aba e devolver as linhas para importar no D1
      const resp = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        redirect: 'follow',
        body: JSON.stringify({ acao: 'ler_planilha_para_d1', chave, classe: cl }),
      });
      if (!resp.ok) {
        resultados.push({ classe: cl, ok: false, motivo: `Planilha respondeu HTTP ${resp.status}` });
        continue;
      }
      const dados = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        erro?: string;
        linhas?: z.infer<typeof esquemaLinhaSync>[];
      };
      if (!dados.ok || !Array.isArray(dados.linhas) || dados.linhas.length === 0) {
        resultados.push({ classe: cl, ok: false, motivo: dados.erro ?? 'Sem linhas válidas na planilha.' });
        continue;
      }
      const tabela = tabelaDaClasse(cl)!;
      await c.env.DB.prepare(`DELETE FROM ${tabela}`).run();
      const stmts = dados.linhas.map((l, idx) =>
        c.env.DB.prepare(
          `INSERT INTO ${tabela}
            (classe, disciplina, trimestre, numero_unidade_tematica, unidade_titulo,
             tema, subtema, conteudos, resumo, objectivos,
             perguntas, opcoes, respostas, explicacao, sugestoes, ordem, actualizado_em)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, datetime('now'))`
        ).bind(
          cl,
          l.disciplina || 'TIC',
          l.trimestre,
          l.numero_unidade_tematica,
          tituloUnidade(cl, l.numero_unidade_tematica, l.unidade_titulo),
          l.tema,
          l.subtema,
          l.conteudos,
          l.resumo,
          l.objectivos,
          l.perguntas,
          l.opcoes,
          l.respostas,
          l.explicacao,
          l.sugestoes || '',
          idx + 1
        )
      );
      for (let i = 0; i < stmts.length; i += 25) {
        await c.env.DB.batch(stmts.slice(i, i + 25));
      }
      resultados.push({ classe: cl, ok: true, subtemas: dados.linhas.length });
    }
  }

  return c.json({ ok: true, direcao: parsed.data.direcao, resultados });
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
  conteudos: z.string().trim().min(20).max(30000),
  resumo: z.string().trim().min(10).max(5000),
  objectivos: z.string().trim().min(5).max(5000),
  perguntas: z.string().trim().min(5).max(25000),
  opcoes: z.string().trim().min(5).max(35000),
  respostas: z.string().trim().min(1).max(5000),
  explicacao: z.string().trim().min(5).max(35000),
  sugestoes: z.string().trim().max(5000).default(''),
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
    const { results } = await c.env.DB.prepare(`SELECT * FROM ${tabela}`).all<LinhaClasse>();
    const unidades = new Set(results.map((r) => r.numero_unidade_tematica)).size;
    const temas = new Set(results.map((r) => r.tema)).size;
    const perguntas = results.reduce((acc, r) => acc + extrairPerguntas(r).length, 0);
    classes.push({
      classe: cl,
      nome: `${cl}ª Classe`,
      tabela,
      unidades,
      temas,
      subtemas: results.length,
      perguntas,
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

  const { results: linhasGravadas } = await c.env.DB.prepare(`SELECT * FROM ${tabela}`).all<LinhaClasse>();
  const unidades = new Set(linhasGravadas.map((r) => r.numero_unidade_tematica)).size;
  const temas = new Set(linhasGravadas.map((r) => r.tema)).size;
  const perguntas = linhasGravadas.reduce((acc, r) => acc + extrairPerguntas(r).length, 0);

  c.header('Cache-Control', 'no-store');
  return c.json({
    ok: true,
    classe,
    tabela,
    unidades,
    temas,
    subtemas: linhasGravadas.length,
    perguntas,
  });
});

app.route('/v1', v1);
app.notFound((c) => c.json({ erro: 'Recurso não encontrado.' }, 404));
app.onError((err, c) => {
  console.error('[conteudos-worker]', c.req.method, new URL(c.req.url).pathname, err.message);
  return c.json({ erro: 'Erro interno. Tente novamente.' }, 500);
});

export default app;
