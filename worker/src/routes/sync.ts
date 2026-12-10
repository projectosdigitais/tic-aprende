import { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../types';
import { limitarTaxa } from '../middleware/rateLimit';
import { lerJson } from '../lib/http';

/**
 * Rota administrativa segura para receber dados da planilha Google Sheets
 * (via Google Apps Script) e actualizar o banco D1 por classe.
 * Protegida por segredo forte (SYNC_SECRET) com comparação em tempo constante.
 */
const sync = new Hono<AppEnv>();

const TITULOS_UNIDADES: Record<number, Record<number, string>> = {
  7: {
    1: 'Tecnologias de Informação e Comunicação e Componentes Básicos de Sistemas Computacionais',
    2: 'Comunicação e Cidadania Digital',
    3: 'Introdução à CiberSegurança e Aplicações de TIC',
  },
  8: {
    1: 'Componentes Básicos de Sistemas Computacionais',
    2: 'Comunicação e Cidadania Digital e Introdução à CiberSegurança',
    3: 'Transacções Electrónicas e Aplicações das TIC',
  },
  9: {
    1: 'Componentes Básicos de Sistemas Computacionais (Aplicativos)',
    2: 'Introdução à Programação',
    3: 'Programação em Scratch',
  },
  10: {
    1: 'Fundamentos de Desenvolvimento Web e Aplicações Práticas das TIC',
    2: 'Introdução à Robótica e sua Programação',
    3: 'Inteligência Artificial e suas Aplicações no contexto STEM',
  },
  11: {
    1: 'Fundamentos de Base de Dados e sua Aplicação',
    2: 'Páginas Web Dinâmicas',
    3: 'Trabalho com Projectos STEM',
  },
  12: {
    1: 'Introdução Prática às Redes de Computadores',
    2: 'Tecnologias Assistivas',
    3: 'Trabalho com Projectos STEM voltados para as Tecnologias Assistivas',
  },
};

const esquemaOpcao = z.object({
  texto: z.string().trim().min(1).max(400),
  correta: z.boolean(),
});

const esquemaPergunta = z.object({
  enunciado: z.string().trim().min(3).max(800),
  tipo: z.enum(['multipla', 'vf']),
  explicacao: z.string().trim().max(1200).default(''),
  opcoes: z.array(esquemaOpcao).min(2).max(4),
});

const esquemaLinha = z.object({
  disciplina: z.string().trim().min(1).max(60).default('TIC'),
  trimestre: z.string().trim().min(3).max(40),
  numero_unidade_tematica: z.coerce.number().int().min(1).max(20),
  unidade_titulo: z.string().trim().max(220).optional(),
  tema: z.string().trim().min(2).max(220),
  subtema: z.string().trim().min(2).max(260),
  conteudos: z.string().trim().min(20).max(20000),
  resumo: z.string().trim().min(10).max(4000),
  objectivos: z.string().trim().min(5).max(4000),
  sugestoes: z.string().trim().max(4000).default(''),
  perguntas: z.array(esquemaPergunta).max(20).default([]),
});

const esquemaSincronizacao = z
  .object({
    classe: z.coerce.number().int().min(7).max(12),
    linhas: z.array(esquemaLinha).min(1).max(150),
  })
  .strict();

/** Comparação em tempo constante usando SHA-256 + timingSafeEqual (anti timing-attack). */
async function segredoValido(enviado: string | undefined, esperado: string | undefined): Promise<boolean> {
  if (!enviado || !esperado || esperado.length < 24) return false;
  const enc = new TextEncoder();
  const [h1, h2] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(enviado)),
    crypto.subtle.digest('SHA-256', enc.encode(esperado)),
  ]);
  return (crypto.subtle as SubtleCrypto & { timingSafeEqual(a: BufferSource, b: BufferSource): boolean }).timingSafeEqual(h1, h2);
}

function criarSlug(classe: number, unidade: number, texto: string, indice: number): string {
  const limpo = texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 75);
  return `c${classe}-u${unidade}-${indice}-${limpo || 'licao'}`;
}

function estimarDuracao(texto: string): number {
  const palavras = texto.trim().split(/\s+/).length;
  return Math.max(5, Math.min(45, Math.round(palavras / 25)));
}

// Autenticação por segredo para todas as rotas /v1/admin/*
sync.use('*', limitarTaxa('sensivel'), async (c, next) => {
  const chave = c.req.header('X-Sync-Key');
  const ok = await segredoValido(chave, c.env.SYNC_SECRET);
  if (!ok) return c.json({ erro: 'Chave de sincronização inválida ou ausente.' }, 401);
  await next();
});

// GET /v1/admin/estado — verifica ligação e contagem actual por classe no D1
sync.get('/estado', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT c.id AS classe, c.nome,
            (SELECT COUNT(*) FROM unidades u WHERE u.classe_id = c.id) AS unidades,
            (SELECT COUNT(*) FROM licoes l JOIN unidades u ON u.id = l.unidade_id WHERE u.classe_id = c.id) AS licoes,
            (SELECT COUNT(*) FROM exercicios e WHERE e.classe_id = c.id) AS exercicios,
            (SELECT COUNT(*) FROM perguntas p JOIN exercicios e ON e.id = p.exercicio_id WHERE e.classe_id = c.id) AS perguntas
       FROM classes c
      ORDER BY c.id`
  ).all();
  c.header('Cache-Control', 'no-store');
  return c.json({ estado: 'ok', classes: results });
});

// POST /v1/admin/sincronizar-classe — substitui os conteúdos de UMA classe no D1
sync.post('/sincronizar-classe', async (c) => {
  const corpo = await lerJson(c);
  const parsed = esquemaSincronizacao.safeParse(corpo);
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
  const db = c.env.DB;

  // Garantir que a classe existe
  await db
    .prepare('INSERT OR IGNORE INTO classes (id, nome, descricao, ordem) VALUES (?1, ?2, ?3, ?1)')
    .bind(classe, `${classe}ª Classe`, `Programa oficial de TIC — ${classe}ª Classe`)
    .run();

  // Limpar apenas dados anteriores desta classe (ON DELETE CASCADE remove lições, perguntas e opções)
  await db.batch([
    db.prepare('DELETE FROM exercicios WHERE classe_id = ?1').bind(classe),
    db.prepare('DELETE FROM unidades WHERE classe_id = ?1').bind(classe),
  ]);

  // 1) Criar unidades únicas por (trimestre, numero_unidade_tematica)
  const unidadesMap = new Map<string, number>();
  let ordemUnidade = 0;

  for (const l of linhas) {
    const chave = `${l.trimestre}::${l.numero_unidade_tematica}`;
    if (unidadesMap.has(chave)) continue;
    ordemUnidade++;
    const titulo =
      l.unidade_titulo ||
      TITULOS_UNIDADES[classe]?.[l.numero_unidade_tematica] ||
      `Unidade Temática ${l.numero_unidade_tematica}`;

    const res = await db
      .prepare(
        `INSERT INTO unidades (classe_id, titulo, descricao, ordem, trimestre, numero)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6) RETURNING id`
      )
      .bind(classe, titulo, `${l.trimestre} · Unidade Temática ${l.numero_unidade_tematica}`, ordemUnidade, l.trimestre, l.numero_unidade_tematica)
      .first<{ id: number }>();

    if (!res) throw new Error('Falha ao criar unidade');
    unidadesMap.set(chave, res.id);
  }

  // 2) Inserir lições em lote (1 linha = 1 subtema próprio)
  const stmtsLicoes: D1PreparedStatement[] = [];
  const exerciciosPorTema = new Map<
    string,
    { unidadeId: number; trimestre: string; tema: string; perguntas: z.infer<typeof esquemaPergunta>[] }
  >();

  linhas.forEach((l, idx) => {
    const unidadeId = unidadesMap.get(`${l.trimestre}::${l.numero_unidade_tematica}`)!;
    const slug = criarSlug(classe, l.numero_unidade_tematica, l.subtema, idx + 1);
    const duracao = estimarDuracao(l.conteudos);

    stmtsLicoes.push(
      db
        .prepare(
          `INSERT INTO licoes
            (unidade_id, slug, titulo, resumo, conteudo, duracao_min, ordem, publicado,
             disciplina, trimestre, tema, subtema, objectivos, sugestoes, actualizado_em)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 1, ?8, ?9, ?10, ?11, ?12, ?13, datetime('now'))`
        )
        .bind(
          unidadeId,
          slug,
          l.subtema,
          l.resumo,
          l.conteudos,
          duracao,
          idx + 1,
          l.disciplina,
          l.trimestre,
          l.tema,
          l.subtema,
          l.objectivos,
          l.sugestoes
        )
    );

    if (l.perguntas.length > 0) {
      const chaveEx = `${unidadeId}::${l.tema}`;
      const atual = exerciciosPorTema.get(chaveEx);
      if (atual) {
        atual.perguntas.push(...l.perguntas);
      } else {
        exerciciosPorTema.set(chaveEx, {
          unidadeId,
          trimestre: l.trimestre,
          tema: l.tema,
          perguntas: [...l.perguntas],
        });
      }
    }
  });

  // Executar inserção de lições em lotes de 25
  for (let i = 0; i < stmtsLicoes.length; i += 25) {
    await db.batch(stmtsLicoes.slice(i, i + 25));
  }

  // 3) Criar 1 exercício por Tema (agrupando as perguntas dos seus subtemas)
  let ordemEx = 0;
  let totalPerguntas = 0;
  const dificuldade = classe <= 7 ? 'facil' : classe <= 9 ? 'medio' : 'dificil';

  for (const grupo of exerciciosPorTema.values()) {
    ordemEx++;
    const ex = await db
      .prepare(
        `INSERT INTO exercicios (classe_id, unidade_id, titulo, descricao, dificuldade, ordem, publicado, trimestre)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?7) RETURNING id`
      )
      .bind(
        classe,
        grupo.unidadeId,
        grupo.tema,
        `${grupo.trimestre} · Exercícios sobre ${grupo.tema}`,
        dificuldade,
        ordemEx,
        grupo.trimestre
      )
      .first<{ id: number }>();

    if (!ex) throw new Error('Falha ao criar exercício');

    // Inserir perguntas com RETURNING id
    const stmtsPerg = grupo.perguntas.map((p, pIdx) =>
      db
        .prepare(
          `INSERT INTO perguntas (exercicio_id, enunciado, explicacao, ordem, tipo)
           VALUES (?1, ?2, ?3, ?4, ?5) RETURNING id`
        )
        .bind(ex.id, p.enunciado, p.explicacao, pIdx + 1, p.tipo)
    );

    const pergIds: number[] = [];
    for (let i = 0; i < stmtsPerg.length; i += 25) {
      const resLote = await db.batch(stmtsPerg.slice(i, i + 25));
      for (const r of resLote) {
        const id = (r.results?.[0] as { id?: number } | undefined)?.id;
        if (id) pergIds.push(id);
      }
    }

    const stmtsOpcoes: D1PreparedStatement[] = [];
    grupo.perguntas.forEach((p, pIdx) => {
      const pid = pergIds[pIdx];
      if (!pid) return;
      totalPerguntas++;
      p.opcoes.forEach((o, oIdx) => {
        stmtsOpcoes.push(
          db
            .prepare('INSERT INTO opcoes (pergunta_id, texto, correta, ordem) VALUES (?1, ?2, ?3, ?4)')
            .bind(pid, o.texto, o.correta ? 1 : 0, oIdx + 1)
        );
      });
    });

    for (let i = 0; i < stmtsOpcoes.length; i += 40) {
      await db.batch(stmtsOpcoes.slice(i, i + 40));
    }
  }

  c.header('Cache-Control', 'no-store');
  return c.json({
    ok: true,
    classe,
    unidades: unidadesMap.size,
    licoes: linhas.length,
    exercicios: ordemEx,
    perguntas: totalPerguntas,
  });
});

export default sync;
