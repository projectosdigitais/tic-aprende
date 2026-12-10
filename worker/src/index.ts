import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import type { AppEnv } from './types';
import { limitarTaxa } from './middleware/rateLimit';
import publico from './routes/publico';
import perfil from './routes/perfil';
import conteudos from './routes/conteudos';
import exercicios from './routes/exercicios';
import livros from './routes/livros';
import sync from './routes/sync';

const app = new Hono<AppEnv>();

// 1) Cabeçalhos de segurança em todas as respostas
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

// 2) CORS: só o site oficial (GitHub Pages) pode chamar a API pelo browser
app.use('*', async (c, next) => {
  const permitidas = (c.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const middleware = cors({
    origin: (origem) => (permitidas.includes(origem) ? origem : null),
    allowMethods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
    credentials: false,
  });
  return middleware(c, next);
});

// 3) Bloqueia métodos não usados e corpos grandes (2 MB só na sincronização admin; 16 KB no resto)
app.use('*', async (c, next) => {
  if (!['GET', 'POST', 'PATCH', 'OPTIONS'].includes(c.req.method)) {
    return c.json({ erro: 'Método não permitido.' }, 405);
  }
  await next();
});
app.use('/v1/admin/*', bodyLimit({ maxSize: 2 * 1024 * 1024, onError: (c) => c.json({ erro: 'Lote demasiado grande.' }, 413) }));
app.use('*', async (c, next) => {
  if (c.req.path.startsWith('/v1/admin/')) return next();
  return bodyLimit({ maxSize: 16 * 1024, onError: (ctx) => ctx.json({ erro: 'Pedido demasiado grande.' }, 413) })(c, next);
});

// 4) API versionada
const v1 = new Hono<AppEnv>();
v1.use('*', limitarTaxa('geral'));
v1.get('/saude', (c) => c.json({ estado: 'ok', servico: 'tic-aprende-api' }));
v1.route('/', publico);
v1.route('/perfil', perfil);
v1.route('/', conteudos);
v1.route('/exercicios', exercicios);
v1.route('/livros', livros);
v1.route('/admin', sync);

app.route('/v1', v1);

app.notFound((c) => c.json({ erro: 'Recurso não encontrado.' }, 404));
app.onError((err, c) => {
  // Regista o erro internamente, mas nunca expõe detalhes ao cliente
  console.error('[erro]', c.req.method, new URL(c.req.url).pathname, err.message);
  return c.json({ erro: 'Erro interno. Tente novamente mais tarde.' }, 500);
});

export default app;
