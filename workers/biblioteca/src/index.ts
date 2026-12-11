import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import type { AppEnv, Env, LivroBiblioteca } from './types';
import { exigirAutenticacao, limitarTaxa } from './middleware/seguranca';

const app = new Hono<AppEnv>();

// Catálogo base exibido enquanto o utilizador ainda não configurou o Supabase
const CATALOGO_BASE: LivroBiblioteca[] = [
  {
    id: 'programa-1-ciclo',
    classe: null,
    titulo: 'Programa de Ensino de TIC — 1º Ciclo (7ª, 8ª e 9ª Classes)',
    categoria: 'programa',
    autor: 'INDE / MEC Moçambique',
    descricao: 'Documento curricular oficial do 1º Ciclo do Ensino Secundário com objectivos, unidades temáticas e competências.',
    caminho: null,
    tamanho_kb: null,
    disponivel: false,
  },
  {
    id: 'programa-2-ciclo',
    classe: null,
    titulo: 'Programa de Ensino de TIC — 2º Ciclo (10ª, 11ª e 12ª Classes)',
    categoria: 'programa',
    autor: 'INDE / MEC Moçambique',
    descricao: 'Documento curricular oficial do 2º Ciclo do Ensino Secundário abrangendo redes, programação, bases de dados e IA.',
    caminho: null,
    tamanho_kb: null,
    disponivel: false,
  },
  {
    id: 'manual-7',
    classe: 7,
    titulo: 'Manual de TIC — 7ª Classe',
    categoria: 'manual',
    autor: 'TIC-APRENDE · Apoio Escolar',
    descricao: 'Introdução à Informática, Hardware, Software, Sistema Operativo e Processamento de Texto.',
    caminho: null,
    tamanho_kb: null,
    disponivel: false,
  },
  {
    id: 'manual-8',
    classe: 8,
    titulo: 'Manual de TIC — 8ª Classe',
    categoria: 'manual',
    autor: 'TIC-APRENDE · Apoio Escolar',
    descricao: 'Folha de Cálculo, Apresentações Electrónicas, Internet e Cidadania Digital.',
    caminho: null,
    tamanho_kb: null,
    disponivel: false,
  },
  {
    id: 'manual-9',
    classe: 9,
    titulo: 'Manual de TIC — 9ª Classe',
    categoria: 'manual',
    autor: 'TIC-APRENDE · Apoio Escolar',
    descricao: 'Redes de Computadores, Segurança Digital e Introdução à Programação.',
    caminho: null,
    tamanho_kb: null,
    disponivel: false,
  },
  {
    id: 'manual-10',
    classe: 10,
    titulo: 'Manual de TIC — 10ª Classe',
    categoria: 'manual',
    autor: 'TIC-APRENDE · Apoio Escolar',
    descricao: 'Sistemas Informáticos, Algoritmos, Bases de Dados e Inteligência Artificial.',
    caminho: null,
    tamanho_kb: null,
    disponivel: false,
  },
  {
    id: 'manual-11',
    classe: 11,
    titulo: 'Manual de TIC — 11ª Classe',
    categoria: 'manual',
    autor: 'TIC-APRENDE · Apoio Escolar',
    descricao: 'Programação Estruturada, Desenvolvimento Web e Administração de Redes.',
    caminho: null,
    tamanho_kb: null,
    disponivel: false,
  },
  {
    id: 'manual-12',
    classe: 12,
    titulo: 'Manual de TIC — 12ª Classe',
    categoria: 'manual',
    autor: 'TIC-APRENDE · Apoio Escolar',
    descricao: 'Engenharia de Software, Projecto Tecnológico, Segurança e Preparação para Exames.',
    caminho: null,
    tamanho_kb: null,
    disponivel: false,
  },
];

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

function inteiroEntre(valor: string | undefined, min: number, max: number): number | null {
  if (!valor || !/^\d+$/.test(valor)) return null;
  const n = Number(valor);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

function caminhoStorageSeguro(raw: string): string | null {
  const limpo = raw.trim().replace(/^\/+/, '');
  if (!limpo || limpo.length > 260) return null;
  if (limpo.includes('..') || limpo.includes('\\') || /[\u0000-\u001F\u007F]/.test(limpo)) return null;
  if (!/^[A-Za-z0-9À-ÿ._/ ()-]+\.pdf$/i.test(limpo)) return null;
  return limpo;
}

function inferirClasseDoNome(nome: string): number | null {
  const m = /(?:^|[^0-9])(7|8|9|10|11|12)(?:a|ª|\s|_|-|$)/i.exec(nome);
  return m ? Number(m[1]) : null;
}

function inferirCategoria(nome: string, valor?: string | null): 'manual' | 'programa' | 'guia' {
  const v = (valor ?? '').toLowerCase();
  if (v === 'manual' || v === 'programa' || v === 'guia') return v;
  const n = nome.toLowerCase();
  if (n.includes('programa') || n.startsWith('pe_') || n.includes('curricul')) return 'programa';
  if (n.includes('guia') || n.includes('ficha') || n.includes('apoio')) return 'guia';
  return 'manual';
}

function tituloLegivel(nomeFicheiro: string): string {
  const base = nomeFicheiro.split('/').pop() ?? nomeFicheiro;
  return base
    .replace(/\.pdf$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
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
}

interface ItemStorageSupabase {
  name: string;
  id?: string | null;
  metadata?: { size?: number; mimetype?: string } | null;
}

async function listarDaTabela(
  cfg: { url: string; key: string; tabela: string }
): Promise<LivroBiblioteca[] | null> {
  const r = await fetch(
    `${cfg.url}/rest/v1/${encodeURIComponent(cfg.tabela)}?select=id,classe,titulo,categoria,autor,descricao,caminho_storage,tamanho_kb&publicado=eq.true&order=classe.asc.nullslast,ordem.asc,titulo.asc`,
    {
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        Accept: 'application/json',
      },
    }
  );
  if (!r.ok) return null;
  const linhas = (await r.json()) as LinhaTabelaSupabase[];
  if (!Array.isArray(linhas) || linhas.length === 0) return [];

  return linhas
    .map((l) => {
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
      };
    });
}

async function listarPastaStorage(
  cfg: { url: string; key: string; bucket: string },
  prefixo = ''
): Promise<LivroBiblioteca[]> {
  const r = await fetch(`${cfg.url}/storage/v1/object/list/${encodeURIComponent(cfg.bucket)}`, {
    method: 'POST',
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': 'application/json',
    },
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
    // Em Supabase Storage, pastas vêm com id === null / metadata === null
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
    });
  }

  for (const pasta of subpastas.slice(0, 12)) {
    const sub = await listarPastaStorage(cfg, pasta);
    livros.push(...sub);
  }
  return livros;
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
    allowMethods: ['GET', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    exposeHeaders: ['Content-Disposition', 'Content-Length', 'Content-Type'],
    maxAge: 600,
    credentials: false,
  })(c, next);
});

app.use('*', async (c, next) => {
  if (!['GET', 'OPTIONS'].includes(c.req.method)) {
    return c.json({ erro: 'Método não permitido.' }, 405);
  }
  await next();
});

const v1 = new Hono<AppEnv>();
v1.use('*', limitarTaxa('geral'));

v1.get('/saude', (c) =>
  c.json({
    estado: 'ok',
    servico: 'tic-aprende-biblioteca',
    destino: 'supabase',
    supabaseConfigurado: Boolean(supabaseConfigurado(c.env)),
  })
);

// GET /v1/livros?classe=7&categoria=manual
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
    const daTabela = await listarDaTabela(cfg);
    if (daTabela && daTabela.length > 0) {
      livros = daTabela;
    } else {
      livros = await listarPastaStorage(cfg);
    }
  } else {
    livros = CATALOGO_BASE;
  }

  const filtrados = livros.filter((l) => {
    if (classe !== null && l.classe !== null && l.classe !== classe) return false;
    if (categoria !== null && l.categoria !== categoria) return false;
    return true;
  });

  c.header('Cache-Control', 'private, max-age=120');
  return c.json({
    configurado,
    total: filtrados.length,
    livros: filtrados,
  });
});

// GET /v1/livros/ficheiro?caminho=...&modo=ver|baixar
// Faz proxy seguro do PDF no Supabase Storage para permitir capa (página 1), pré-visualização e download!
v1.get('/livros/ficheiro', exigirAutenticacao, limitarTaxa('sensivel'), async (c) => {
  const cfg = supabaseConfigurado(c.env);
  if (!cfg) {
    return c.json({ erro: 'A Biblioteca no Supabase ainda não foi ligada com as suas credenciais.' }, 503);
  }

  const caminhoRaw = c.req.query('caminho') ?? '';
  const caminho = caminhoStorageSeguro(caminhoRaw);
  if (!caminho) return c.json({ erro: 'Caminho de ficheiro PDF inválido.' }, 400);

  const modo = c.req.query('modo') === 'baixar' ? 'attachment' : 'inline';
  const codificado = caminho
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');

  const headersSupa = {
    apikey: cfg.key,
    Authorization: `Bearer ${cfg.key}`,
  };

  let resp = await fetch(`${cfg.url}/storage/v1/object/authenticated/${encodeURIComponent(cfg.bucket)}/${codificado}`, {
    headers: headersSupa,
  });
  if (resp.status === 400 || resp.status === 404) {
    resp = await fetch(`${cfg.url}/storage/v1/object/public/${encodeURIComponent(cfg.bucket)}/${codificado}`, {
      headers: headersSupa,
    });
  }

  if (!resp.ok || !resp.body) {
    return c.json({ erro: 'Ficheiro PDF não encontrado na biblioteca.' }, 404);
  }

  const nomeBase = (caminho.split('/').pop() ?? 'documento.pdf').replace(/[^A-Za-z0-9À-ÿ._ -]/g, '_');
  const headers = new Headers();
  headers.set('Content-Type', 'application/pdf');
  headers.set('Content-Disposition', `${modo}; filename="${nomeBase}"`);
  headers.set('Cache-Control', 'private, max-age=300');
  const len = resp.headers.get('Content-Length');
  if (len) headers.set('Content-Length', len);

  return new Response(resp.body, { status: 200, headers });
});

app.route('/v1', v1);
app.notFound((c) => c.json({ erro: 'Recurso não encontrado.' }, 404));
app.onError((err, c) => {
  console.error('[biblioteca-worker]', c.req.method, new URL(c.req.url).pathname, err.message);
  return c.json({ erro: 'Erro interno na biblioteca. Tente novamente.' }, 500);
});

export default app;
