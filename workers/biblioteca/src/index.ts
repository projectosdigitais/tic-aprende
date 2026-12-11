import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import type { AppEnv, Env, LivroBiblioteca } from './types';
import { exigirAdmin, exigirAutenticacao, limitarTaxa } from './middleware/seguranca';

const app = new Hono<AppEnv>();

const CATALOGO_BASE: LivroBiblioteca[] = [
  {
    id: 'programa-1-ciclo',
    classe: null,
    titulo: 'Programa de Ensino de TIC — 1º Ciclo (7ª, 8ª e 9ª Classes)',
    categoria: 'programa',
    autor: 'INDE / MEC Moçambique',
    descricao: 'Documento curricular oficial do 1º Ciclo do Ensino Secundário com objectivos e unidades temáticas.',
    caminho: null,
    tamanho_kb: null,
    disponivel: false,
    publicado: true,
    origem: 'catalogo',
  },
  {
    id: 'programa-2-ciclo',
    classe: null,
    titulo: 'Programa de Ensino de TIC — 2º Ciclo (10ª, 11ª e 12ª Classes)',
    categoria: 'programa',
    autor: 'INDE / MEC Moçambique',
    descricao: 'Documento curricular oficial do 2º Ciclo abrangendo redes, programação, bases de dados e IA.',
    caminho: null,
    tamanho_kb: null,
    disponivel: false,
    publicado: true,
    origem: 'catalogo',
  },
];

/**
 * Cabeçalhos oficiais Supabase:
 * - Novas chaves opacas (`sb_secret_...` / `sb_publishable_...`) usam APENAS o cabeçalho `apikey` (não JWT Bearer).
 * - Chaves JWT legadas (`eyJ...`) usam `apikey` + `Authorization: Bearer`.
 */
function headersSupabase(key: string, extras: Record<string, string> = {}): Record<string, string> {
  const base: Record<string, string> =
    key.startsWith('sb_secret_') || key.startsWith('sb_publishable_')
      ? { apikey: key }
      : { apikey: key, Authorization: `Bearer ${key}` };
  return { ...base, ...extras };
}

function supabaseUrlLimpa(env: Env): string | null {
  const u = (env.SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  if (!u || u.includes('__SUPABASE_URL__')) return null;
  try {
    const parsed = new URL(u);
    if (parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function supabaseConfigurado(env: Env): { url: string; key: string; bucket: string; tabela: string } | null {
  const url = supabaseUrlLimpa(env);
  const key = (env.SUPABASE_KEY ?? '').trim();
  if (!url || !key || key.includes('__SUPABASE_KEY__')) return null;
  const bucketRaw = (env.SUPABASE_BUCKET ?? 'biblioteca').trim();
  const bucket = bucketRaw && !bucketRaw.includes('__SUPABASE_BUCKET__') ? bucketRaw : 'biblioteca';
  const tabela = (env.SUPABASE_TABELA ?? 'livros').trim() || 'livros';
  return { url, key, bucket, tabela };
}

function inteiroEntre(valor: string | undefined | null, min: number, max: number): number | null {
  if (!valor || !/^\d+$/.test(valor.trim())) return null;
  const n = Number(valor.trim());
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

function caminhoStorageSeguro(raw: string): string | null {
  const limpo = raw.trim().replace(/^\/+/, '');
  if (!limpo || limpo.length > 260) return null;
  if (limpo.includes('..') || limpo.includes('\\') || /[\u0000-\u001F\u007F]/.test(limpo)) return null;
  if (!/^[A-Za-z0-9À-ÿ._/ ()-]+\.pdf$/i.test(limpo)) return null;
  return limpo;
}

function slugFicheiro(nome: string): string {
  const base = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 64);
  return `${base || 'documento'}-${Date.now().toString(36)}.pdf`;
}

function inferirClasseDoNome(nome: string): number | null {
  const m = /(?:^|[^0-9])(7|8|9|10|11|12)(?:a|ª|\s|_|-|$)/i.exec(nome);
  return m ? Number(m[1]) : null;
}

function inferirCategoria(nome: string, valor?: string | null): 'manual' | 'programa' | 'guia' {
  const v = (valor ?? '').toLowerCase().trim();
  if (v === 'manual' || v === 'programa' || v === 'guia') return v;
  const n = nome.toLowerCase();
  if (n.includes('programa') || n.startsWith('pe_') || n.includes('curricul')) return 'programa';
  if (n.includes('guia') || n.includes('ficha') || n.includes('apoio')) return 'guia';
  return 'manual';
}

function tituloLegivel(nomeFicheiro: string): string {
  const base = nomeFicheiro.split('/').pop() ?? nomeFicheiro;
  return base.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function codificarCaminho(caminho: string): string {
  return caminho
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

interface LinhaTabelaSupabase {
  id: string | number;
  classe?: number | null;
  titulo?: string;
  categoria?: string | null;
  autor?: string | null;
  descricao?: string | null;
  caminho_storage?: string | null;
  tamanho_kb?: number | null;
  publicado?: boolean;
}

interface ItemStorageSupabase {
  name: string;
  id?: string | null;
  metadata?: { size?: number; mimetype?: string } | null;
}

async function listarDaTabela(
  cfg: { url: string; key: string; tabela: string },
  incluirOcultos = false
): Promise<LivroBiblioteca[] | null> {
  const filtroPub = incluirOcultos ? '' : '&publicado=eq.true';
  const r = await fetch(
    `${cfg.url}/rest/v1/${encodeURIComponent(cfg.tabela)}?select=id,classe,titulo,categoria,autor,descricao,caminho_storage,tamanho_kb,publicado${filtroPub}&order=classe.asc.nullslast,ordem.asc,titulo.asc`,
    { headers: headersSupabase(cfg.key, { Accept: 'application/json' }) }
  );
  if (!r.ok) return null;
  const linhas = (await r.json()) as LinhaTabelaSupabase[];
  if (!Array.isArray(linhas)) return null;

  return linhas.map((l) => {
    const caminho = l.caminho_storage ? caminhoStorageSeguro(l.caminho_storage) : null;
    const titulo = (l.titulo ?? '').trim() || (caminho ? tituloLegivel(caminho) : 'Documento PDF');
    return {
      id: String(l.id),
      classe: typeof l.classe === 'number' && l.classe >= 7 && l.classe <= 12 ? l.classe : null,
      titulo,
      categoria: inferirCategoria(titulo, l.categoria),
      autor: (l.autor ?? '').trim() || 'TIC-APRENDE',
      descricao: (l.descricao ?? '').trim() || 'Material didáctico oficial de TIC em formato PDF.',
      caminho,
      tamanho_kb: typeof l.tamanho_kb === 'number' ? l.tamanho_kb : null,
      disponivel: Boolean(caminho),
      publicado: l.publicado !== false,
      origem: 'tabela',
    };
  });
}

async function listarPastaStorage(
  cfg: { url: string; key: string; bucket: string },
  prefixo = ''
): Promise<LivroBiblioteca[]> {
  const r = await fetch(`${cfg.url}/storage/v1/object/list/${encodeURIComponent(cfg.bucket)}`, {
    method: 'POST',
    headers: headersSupabase(cfg.key, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      prefix: prefixo,
      limit: 100,
      offset: 0,
      sortBy: { column: 'name', order: 'asc' },
    }),
  });
  if (!r.ok) return [];
  const itens = (await r.json()) as ItemStorageSupabase[];
  if (!Array.isArray(itens)) return [];

  const livros: LivroBiblioteca[] = [];
  const subpastas: string[] = [];

  for (const it of itens) {
    if (!it.name || it.name.startsWith('.')) continue;
    const caminhoCompleto = prefixo ? `${prefixo}/${it.name}` : it.name;
    if (!it.id && !it.name.toLowerCase().endsWith('.pdf')) {
      if (!prefixo) subpastas.push(caminhoCompleto);
      continue;
    }
    const seguro = caminhoStorageSeguro(caminhoCompleto);
    if (!seguro) continue;
    const tamanho = it.metadata?.size ? Math.max(1, Math.round(it.metadata.size / 1024)) : null;
    const classe = inferirClasseDoNome(seguro);
    const categoria = inferirCategoria(seguro);
    livros.push({
      id: seguro,
      classe,
      titulo: tituloLegivel(seguro),
      categoria,
      autor: categoria === 'programa' ? 'INDE / MEC Moçambique' : 'Biblioteca TIC-APRENDE',
      descricao:
        categoria === 'programa'
          ? 'Programa de Ensino Oficial de TIC em PDF.'
          : classe
            ? `Manual e material de apoio de TIC para a ${classe}ª Classe.`
            : 'Material de apoio de Tecnologias de Informação e Comunicação.',
      caminho: seguro,
      tamanho_kb: tamanho,
      disponivel: true,
      publicado: true,
      origem: 'storage',
    });
  }

  for (const pasta of subpastas.slice(0, 12)) {
    const sub = await listarPastaStorage(cfg, pasta);
    livros.push(...sub);
  }
  return livros;
}

async function garantirBucket(cfg: { url: string; key: string; bucket: string }): Promise<void> {
  const check = await fetch(`${cfg.url}/storage/v1/bucket/${encodeURIComponent(cfg.bucket)}`, {
    headers: headersSupabase(cfg.key),
  });
  if (check.ok) return;
  await fetch(`${cfg.url}/storage/v1/bucket`, {
    method: 'POST',
    headers: headersSupabase(cfg.key, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ id: cfg.bucket, name: cfg.bucket, public: false }),
  }).catch(() => undefined);
}

// 1) Cabeçalhos de segurança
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

// 2) CORS restrito às origens oficiais
app.use('*', async (c, next) => {
  const permitidas = (c.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return cors({
    origin: (origem) => (permitidas.includes(origem) ? origem : null),
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    exposeHeaders: ['Content-Disposition', 'Content-Length', 'Content-Type'],
    maxAge: 600,
    credentials: false,
  })(c, next);
});

app.use('*', async (c, next) => {
  if (!['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'].includes(c.req.method)) {
    return c.json({ erro: 'Método não permitido.' }, 405);
  }
  await next();
});

// Limite de 25 MB para upload de PDFs no painel admin
app.use('/v1/admin/*', bodyLimit({ maxSize: 25 * 1024 * 1024, onError: (c) => c.json({ erro: 'PDF excede o limite de 25 MB.' }, 413) }));

const v1 = new Hono<AppEnv>();
v1.use('*', limitarTaxa('geral'));

v1.get('/saude', (c) => {
  const urlOk = Boolean(supabaseUrlLimpa(c.env));
  const keyOk = Boolean((c.env.SUPABASE_KEY ?? '').trim());
  return c.json({
    estado: 'ok',
    servico: 'tic-aprende-biblioteca',
    destino: 'supabase',
    supabaseConfigurado: urlOk && keyOk,
    temUrl: urlOk,
    temChave: keyOk,
  });
});

// GET /v1/livros?classe=7&categoria=manual (utilizadores autenticados)
v1.get('/livros', exigirAutenticacao, async (c) => {
  const qClasse = c.req.query('classe');
  const classe = qClasse ? inteiroEntre(qClasse, 7, 12) : null;
  if (qClasse && classe === null) return c.json({ erro: 'Classe inválida.' }, 400);

  const qCat = (c.req.query('categoria') ?? '').toLowerCase();
  const categoria = qCat === 'manual' || qCat === 'programa' || qCat === 'guia' ? qCat : null;

  const cfg = supabaseConfigurado(c.env);
  let livros: LivroBiblioteca[] = [];
  let configurado = false;

  if (cfg) {
    configurado = true;
    const daTabela = await listarDaTabela(cfg, false);
    if (daTabela && daTabela.length > 0) livros = daTabela;
    else livros = await listarPastaStorage(cfg);
  } else {
    livros = CATALOGO_BASE;
  }

  const filtrados = livros.filter((l) => {
    if (classe !== null && l.classe !== null && l.classe !== classe) return false;
    if (categoria !== null && l.categoria !== categoria) return false;
    return true;
  });

  c.header('Cache-Control', 'private, max-age=120');
  return c.json({ configurado, total: filtrados.length, livros: filtrados });
});

// GET /v1/livros/ficheiro?caminho=...&modo=ver|baixar
v1.get('/livros/ficheiro', exigirAutenticacao, limitarTaxa('sensivel'), async (c) => {
  const cfg = supabaseConfigurado(c.env);
  if (!cfg) return c.json({ erro: 'A Biblioteca no Supabase ainda não tem a URL do projecto configurada no Worker.' }, 503);

  const caminho = caminhoStorageSeguro(c.req.query('caminho') ?? '');
  if (!caminho) return c.json({ erro: 'Caminho de ficheiro PDF inválido.' }, 400);

  const modo = c.req.query('modo') === 'baixar' ? 'attachment' : 'inline';
  const codificado = codificarCaminho(caminho);
  const hdrs = headersSupabase(cfg.key);

  let resp = await fetch(`${cfg.url}/storage/v1/object/authenticated/${encodeURIComponent(cfg.bucket)}/${codificado}`, {
    headers: hdrs,
  });
  if (resp.status === 400 || resp.status === 404) {
    resp = await fetch(`${cfg.url}/storage/v1/object/public/${encodeURIComponent(cfg.bucket)}/${codificado}`, {
      headers: hdrs,
    });
  }

  if (!resp.ok || !resp.body) return c.json({ erro: 'Ficheiro PDF não encontrado na biblioteca.' }, 404);

  const nomeBase = (caminho.split('/').pop() ?? 'documento.pdf').replace(/[^A-Za-z0-9À-ÿ._ -]/g, '_');
  const headers = new Headers();
  headers.set('Content-Type', 'application/pdf');
  headers.set('Content-Disposition', `${modo}; filename="${nomeBase}"`);
  headers.set('Cache-Control', 'private, max-age=300');
  const len = resp.headers.get('Content-Length');
  if (len) headers.set('Content-Length', len);

  return new Response(resp.body, { status: 200, headers });
});

// =====================================================================
// ADMIN BIBLIOTECA — CARREGAR, EDITAR E ELIMINAR PDFs NO SUPABASE
// =====================================================================
v1.get('/admin/livros', exigirAutenticacao, exigirAdmin, async (c) => {
  const urlOk = Boolean(supabaseUrlLimpa(c.env));
  const keyOk = Boolean((c.env.SUPABASE_KEY ?? '').trim());
  const cfg = supabaseConfigurado(c.env);

  if (!cfg) {
    return c.json({
      configurado: false,
      temUrl: urlOk,
      temChave: keyOk,
      bucket: c.env.SUPABASE_BUCKET ?? 'biblioteca',
      livros: [],
    });
  }

  const daTabela = await listarDaTabela(cfg, true);
  const livros = daTabela && daTabela.length > 0 ? daTabela : await listarPastaStorage(cfg);
  c.header('Cache-Control', 'no-store');
  return c.json({
    configurado: true,
    temUrl: true,
    temChave: true,
    bucket: cfg.bucket,
    total: livros.length,
    livros,
  });
});

// POST /v1/admin/livros (multipart/form-data com PDF + metadados)
v1.post('/admin/livros', exigirAutenticacao, exigirAdmin, limitarTaxa('sensivel'), async (c) => {
  const cfg = supabaseConfigurado(c.env);
  if (!cfg) {
    return c.json({ erro: 'Configure SUPABASE_URL e SUPABASE_KEY nas variáveis do Worker Biblioteca.' }, 503);
  }

  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    return c.json({ erro: 'Envie os dados em formato multipart/form-data com o ficheiro PDF.' }, 400);
  }

  const titulo = String(form.get('titulo') ?? '').trim();
  const autor = String(form.get('autor') ?? 'TIC-APRENDE').trim() || 'TIC-APRENDE';
  const descricao = String(form.get('descricao') ?? '').trim();
  const categoria = inferirCategoria(titulo, String(form.get('categoria') ?? 'manual'));
  const classeRaw = String(form.get('classe') ?? '').trim();
  const classe = classeRaw ? inteiroEntre(classeRaw, 7, 12) : null;
  const publicado = String(form.get('publicado') ?? 'true') !== 'false';
  const ficheiro = form.get('ficheiro');

  if (titulo.length < 3 || titulo.length > 200) {
    return c.json({ erro: 'O título do livro deve ter entre 3 e 200 caracteres.' }, 400);
  }
  if (!(ficheiro instanceof File) || ficheiro.size === 0) {
    return c.json({ erro: 'Seleccione um ficheiro PDF válido para carregar.' }, 400);
  }
  if (ficheiro.size > 24 * 1024 * 1024) {
    return c.json({ erro: 'O PDF não pode ultrapassar 24 MB.' }, 413);
  }

  const bytes = new Uint8Array(await ficheiro.arrayBuffer());
  // Verifica assinatura mágica %PDF-
  const assinatura = String.fromCharCode(bytes[0] ?? 0, bytes[1] ?? 0, bytes[2] ?? 0, bytes[3] ?? 0, bytes[4] ?? 0);
  if (assinatura !== '%PDF-') {
    return c.json({ erro: 'O ficheiro escolhido não é um PDF válido.' }, 400);
  }

  const pasta = classe ? `${classe}a-classe` : categoria === 'programa' ? 'programas' : 'geral';
  const caminho = `${pasta}/${slugFicheiro(ficheiro.name || titulo)}`;
  const tamanhoKb = Math.max(1, Math.round(bytes.byteLength / 1024));

  await garantirBucket(cfg);

  // 1) Upload para Supabase Storage
  const upResp = await fetch(
    `${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${codificarCaminho(caminho)}`,
    {
      method: 'POST',
      headers: headersSupabase(cfg.key, {
        'Content-Type': 'application/pdf',
        'x-upsert': 'true',
      }),
      body: bytes,
    }
  );

  if (!upResp.ok) {
    const det = await upResp.text().catch(() => '');
    return c.json({ erro: `Falha ao gravar PDF no Supabase Storage (HTTP ${upResp.status}). ${det.slice(0, 120)}` }, 502);
  }

  // 2) Registo de metadados na tabela `livros` (se a tabela existir no Supabase)
  const insResp = await fetch(`${cfg.url}/rest/v1/${encodeURIComponent(cfg.tabela)}`, {
    method: 'POST',
    headers: headersSupabase(cfg.key, {
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    }),
    body: JSON.stringify({
      classe,
      titulo,
      categoria,
      autor,
      descricao,
      caminho_storage: caminho,
      tamanho_kb: tamanhoKb,
      publicado,
    }),
  });

  let idCriado = caminho;
  if (insResp.ok) {
    const linhas = (await insResp.json().catch(() => [])) as { id?: string | number }[];
    if (linhas[0]?.id !== undefined) idCriado = String(linhas[0].id);
  }

  return c.json(
    {
      ok: true,
      livro: {
        id: idCriado,
        classe,
        titulo,
        categoria,
        autor,
        descricao,
        caminho,
        tamanho_kb: tamanhoKb,
        disponivel: true,
        publicado,
      },
    },
    201
  );
});

// PATCH /v1/admin/livros/:id (editar metadados na tabela `livros`)
v1.patch('/admin/livros/:id', exigirAutenticacao, exigirAdmin, limitarTaxa('sensivel'), async (c) => {
  const cfg = supabaseConfigurado(c.env);
  if (!cfg) return c.json({ erro: 'Supabase não configurado no Worker.' }, 503);

  const id = c.req.param('id');
  if (!/^\d+$/.test(id)) {
    return c.json({ erro: 'A edição de metadados requer a tabela "livros" criada no Supabase (execute supabase-setup.sql).' }, 400);
  }

  const corpo = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!corpo) return c.json({ erro: 'Dados inválidos.' }, 400);

  const patch: Record<string, unknown> = {};
  if (typeof corpo.titulo === 'string' && corpo.titulo.trim().length >= 3) patch.titulo = corpo.titulo.trim().slice(0, 200);
  if (typeof corpo.autor === 'string') patch.autor = corpo.autor.trim().slice(0, 120) || 'TIC-APRENDE';
  if (typeof corpo.descricao === 'string') patch.descricao = corpo.descricao.trim().slice(0, 600);
  if (typeof corpo.categoria === 'string') patch.categoria = inferirCategoria('', corpo.categoria);
  if (corpo.classe === null || corpo.classe === '') patch.classe = null;
  else if (corpo.classe !== undefined) {
    const cl = inteiroEntre(String(corpo.classe), 7, 12);
    if (cl) patch.classe = cl;
  }
  if (typeof corpo.publicado === 'boolean') patch.publicado = corpo.publicado;

  if (Object.keys(patch).length === 0) return c.json({ erro: 'Nenhum campo válido para actualizar.' }, 400);

  const r = await fetch(`${cfg.url}/rest/v1/${encodeURIComponent(cfg.tabela)}?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: headersSupabase(cfg.key, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(patch),
  });
  if (!r.ok) return c.json({ erro: `Não foi possível actualizar o livro (HTTP ${r.status}).` }, 502);

  return c.json({ ok: true, id, actualizado: patch });
});

// DELETE /v1/admin/livros/:id?caminho=...
v1.delete('/admin/livros/:id', exigirAutenticacao, exigirAdmin, limitarTaxa('sensivel'), async (c) => {
  const cfg = supabaseConfigurado(c.env);
  if (!cfg) return c.json({ erro: 'Supabase não configurado no Worker.' }, 503);

  const id = decodeURIComponent(c.req.param('id'));
  let caminho = caminhoStorageSeguro(c.req.query('caminho') ?? '');

  // Se id for numérico, remove da tabela `livros` e descobre o caminho no Storage
  if (/^\d+$/.test(id)) {
    const rGet = await fetch(
      `${cfg.url}/rest/v1/${encodeURIComponent(cfg.tabela)}?id=eq.${encodeURIComponent(id)}&select=caminho_storage`,
      { headers: headersSupabase(cfg.key, { Accept: 'application/json' }) }
    );
    if (rGet.ok) {
      const arr = (await rGet.json().catch(() => [])) as { caminho_storage?: string }[];
      if (arr[0]?.caminho_storage) caminho = caminhoStorageSeguro(arr[0].caminho_storage) ?? caminho;
    }
    await fetch(`${cfg.url}/rest/v1/${encodeURIComponent(cfg.tabela)}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: headersSupabase(cfg.key),
    });
  } else if (!caminho) {
    caminho = caminhoStorageSeguro(id);
  }

  // Apaga o PDF no Storage
  if (caminho) {
    await fetch(`${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}`, {
      method: 'DELETE',
      headers: headersSupabase(cfg.key, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ prefixes: [caminho] }),
    });
  }

  return c.json({ ok: true, id, caminhoRemovido: caminho });
});

app.route('/v1', v1);
app.notFound((c) => c.json({ erro: 'Recurso não encontrado.' }, 404));
app.onError((err, c) => {
  console.error('[biblioteca-worker]', c.req.method, new URL(c.req.url).pathname, err.message);
  return c.json({ erro: 'Erro interno na biblioteca. Tente novamente.' }, 500);
});

export default app;
