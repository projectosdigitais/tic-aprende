import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import type { AppEnv } from './types';
import { exigirAutenticacao, limitarTaxa } from './middleware/seguranca';
import {
  obterDocumento,
  criarDocumento,
  actualizarDocumento,
  gravarSubdocumento,
  listarSubcolecao,
  apagarSubdocumento,
  type Documento,
} from './lib/firestore';
import { esquemaPerfil, esquemaActualizacaoPerfil, esquemaErroEstudo, errosPorCampo } from './lib/validacao';

const COLECAO = 'utilizadores';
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

function perfilPublico(doc: Documento) {
  return {
    nome: doc.nome ?? '',
    celular: doc.celular ?? '',
    nivel: doc.nivel ?? 'estudante',
    classe: doc.classe ?? null,
    escola: doc.escola ?? '',
    email: doc.email ?? null,
    provedor: doc.provedor ?? null,
    criadoEm: doc.criadoEm ?? null,
  };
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
    maxAge: 600,
    credentials: false,
  })(c, next);
});

// 3) Métodos e tamanho máximo do corpo
app.use('*', async (c, next) => {
  if (!['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'].includes(c.req.method)) {
    return c.json({ erro: 'Método não permitido.' }, 405);
  }
  await next();
});
app.use('*', bodyLimit({ maxSize: 32 * 1024, onError: (c) => c.json({ erro: 'Pedido demasiado grande.' }, 413) }));

const v1 = new Hono<AppEnv>();
v1.use('*', limitarTaxa('geral'));

v1.get('/saude', (c) => c.json({ estado: 'ok', servico: 'tic-aprende-auth', destino: 'firebase' }));

// ---------- PERFIL (Firestore: utilizadores/{uid}) ----------
v1.get('/perfil', exigirAutenticacao, async (c) => {
  const { uid } = c.get('utilizador');
  const doc = await obterDocumento(c.env, COLECAO, uid);
  if (!doc) return c.json({ erro: 'Perfil não encontrado.' }, 404);
  c.header('Cache-Control', 'no-store');
  return c.json({ perfil: perfilPublico(doc) });
});

v1.post('/perfil', exigirAutenticacao, limitarTaxa('sensivel'), async (c) => {
  const u = c.get('utilizador');
  const parsed = esquemaPerfil.safeParse(await lerJson(c.req));
  if (!parsed.success) {
    return c.json({ erro: 'Verifique os dados do formulário.', campos: errosPorCampo(parsed.error) }, 400);
  }
  const agora = new Date();
  const dados: Documento = {
    ...parsed.data,
    email: u.email,
    provedor: u.provedor,
    criadoEm: agora,
    actualizadoEm: agora,
  };
  const estado = await criarDocumento(c.env, COLECAO, u.uid, dados);
  if (estado === 'existe') return c.json({ erro: 'Esta conta já tem um perfil.' }, 409);
  return c.json({ perfil: perfilPublico(dados) }, 201);
});

v1.patch('/perfil', exigirAutenticacao, limitarTaxa('sensivel'), async (c) => {
  const { uid } = c.get('utilizador');
  const parsed = esquemaActualizacaoPerfil.safeParse(await lerJson(c.req));
  if (!parsed.success) {
    return c.json({ erro: 'Verifique os dados do formulário.', campos: errosPorCampo(parsed.error) }, 400);
  }
  const dados: Documento = { actualizadoEm: new Date() };
  for (const [k, v] of Object.entries(parsed.data)) if (v !== undefined) dados[k] = v;
  try {
    await actualizarDocumento(c.env, COLECAO, uid, dados);
  } catch {
    return c.json({ erro: 'Não foi possível actualizar o perfil.' }, 400);
  }
  const doc = await obterDocumento(c.env, COLECAO, uid);
  return c.json({ perfil: doc ? perfilPublico(doc) : null });
});

// ---------- MEUS ERROS (Firestore: utilizadores/{uid}/erros/{chave}) ----------
v1.get('/meus-erros', exigirAutenticacao, async (c) => {
  const { uid } = c.get('utilizador');
  const lista = await listarSubcolecao(c.env, COLECAO, uid, 'erros');
  const ordenados = lista.sort((a, b) => String(b.actualizadoEm ?? '').localeCompare(String(a.actualizadoEm ?? '')));
  c.header('Cache-Control', 'no-store');
  return c.json({ erros: ordenados });
});

v1.post('/meus-erros', exigirAutenticacao, limitarTaxa('sensivel'), async (c) => {
  const { uid } = c.get('utilizador');
  const parsed = esquemaErroEstudo.safeParse(await lerJson(c.req));
  if (!parsed.success) {
    return c.json({ erro: 'Dados do erro inválidos.', campos: errosPorCampo(parsed.error) }, 400);
  }
  const { chave, ...resto } = parsed.data;
  await gravarSubdocumento(c.env, COLECAO, uid, 'erros', chave, {
    ...resto,
    actualizadoEm: new Date(),
  });
  return c.json({ ok: true, id: chave }, 201);
});

v1.delete('/meus-erros/:id', exigirAutenticacao, limitarTaxa('sensivel'), async (c) => {
  const { uid } = c.get('utilizador');
  const id = c.req.param('id');
  if (!/^[A-Za-z0-9_-]{3,80}$/.test(id)) return c.json({ erro: 'Identificador inválido.' }, 400);
  await apagarSubdocumento(c.env, COLECAO, uid, 'erros', id);
  return c.json({ ok: true });
});

app.route('/v1', v1);
app.notFound((c) => c.json({ erro: 'Recurso não encontrado.' }, 404));
app.onError((err, c) => {
  console.error('[auth-worker]', c.req.method, new URL(c.req.url).pathname, err.message);
  return c.json({ erro: 'Erro interno. Tente novamente.' }, 500);
});

export default app;
