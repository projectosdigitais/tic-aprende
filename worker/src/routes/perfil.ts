import { Hono } from 'hono';
import type { AppEnv } from '../types';
import { exigirAutenticacao } from '../middleware/auth';
import { limitarTaxa } from '../middleware/rateLimit';
import { obterDocumento, criarDocumento, actualizarDocumento, type Documento } from '../lib/firestore';
import { esquemaPerfil, esquemaActualizacaoPerfil, errosPorCampo } from '../lib/validacao';
import { lerJson } from '../lib/http';

const COLECAO = 'utilizadores';
const perfil = new Hono<AppEnv>();

function paraPublico(doc: Documento) {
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

// GET /v1/perfil — perfil do utilizador autenticado
perfil.get('/', exigirAutenticacao, async (c) => {
  const { uid } = c.get('utilizador');
  const doc = await obterDocumento(c.env, COLECAO, uid);
  if (!doc) return c.json({ erro: 'Perfil não encontrado.' }, 404);
  c.header('Cache-Control', 'no-store');
  return c.json({ perfil: paraPublico(doc) });
});

// POST /v1/perfil — cria o perfil (uma única vez por conta)
perfil.post('/', exigirAutenticacao, limitarTaxa('sensivel'), async (c) => {
  const u = c.get('utilizador');
  const resultado = esquemaPerfil.safeParse(await lerJson(c));
  if (!resultado.success) {
    return c.json({ erro: 'Verifique os dados do formulário.', campos: errosPorCampo(resultado.error) }, 400);
  }

  const agora = new Date();
  const dados: Documento = {
    ...resultado.data,
    email: u.email,
    provedor: u.provedor,
    criadoEm: agora,
    actualizadoEm: agora,
  };

  const estado = await criarDocumento(c.env, COLECAO, u.uid, dados);
  if (estado === 'existe') return c.json({ erro: 'Esta conta já tem um perfil.' }, 409);
  return c.json({ perfil: paraPublico(dados) }, 201);
});

// PATCH /v1/perfil — actualiza dados (o nível NÃO pode ser alterado pelo utilizador)
perfil.patch('/', exigirAutenticacao, limitarTaxa('sensivel'), async (c) => {
  const { uid } = c.get('utilizador');
  const resultado = esquemaActualizacaoPerfil.safeParse(await lerJson(c));
  if (!resultado.success) {
    return c.json({ erro: 'Verifique os dados do formulário.', campos: errosPorCampo(resultado.error) }, 400);
  }

  const dados: Documento = { actualizadoEm: new Date() };
  for (const [k, v] of Object.entries(resultado.data)) if (v !== undefined) dados[k] = v;

  try {
    await actualizarDocumento(c.env, COLECAO, uid, dados);
  } catch {
    return c.json({ erro: 'Não foi possível actualizar o perfil.' }, 400);
  }
  const doc = await obterDocumento(c.env, COLECAO, uid);
  return c.json({ perfil: doc ? paraPublico(doc) : null });
});

export default perfil;
