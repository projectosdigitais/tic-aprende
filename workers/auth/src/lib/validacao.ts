import { z } from 'zod';

const limpar = (s: string) =>
  s
    .normalize('NFC')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const texto = (min: number, max: number, rotulo: string) =>
  z
    .string({ required_error: `${rotulo} é obrigatório.`, invalid_type_error: `${rotulo} inválido.` })
    .max(max * 2, `${rotulo} demasiado longo.`)
    .transform(limpar)
    .pipe(
      z
        .string()
        .min(min, `${rotulo} deve ter pelo menos ${min} caracteres.`)
        .max(max, `${rotulo} deve ter no máximo ${max} caracteres.`)
    );

const nome = texto(3, 80, 'Nome').refine((s) => /^[\p{L}\p{M}' .-]+$/u.test(s), {
  message: 'O nome só pode conter letras, espaços, hífen e apóstrofo.',
});

const celular = z
  .string({ required_error: 'Número de celular é obrigatório.' })
  .max(30)
  .transform((s) => s.replace(/[\s().-]/g, ''))
  .pipe(z.string().regex(/^\+?[0-9]{9,15}$/, 'Número de celular inválido.'));

const classe = z.coerce
  .number({ invalid_type_error: 'Classe inválida.' })
  .int('Classe inválida.')
  .min(7, 'Classe inválida.')
  .max(12, 'Classe inválida.');

export const esquemaPerfil = z
  .object({
    nome,
    celular,
    nivel: z.enum(['estudante', 'professor'], { errorMap: () => ({ message: 'Escolha Estudante ou Professor.' }) }),
    classe,
    escola: texto(2, 120, 'Escola'),
  })
  .strict();

export const esquemaActualizacaoPerfil = z
  .object({
    nome: nome.optional(),
    celular: celular.optional(),
    classe: classe.optional(),
    escola: texto(2, 120, 'Escola').optional(),
  })
  .strict()
  .refine((o) => Object.keys(o).length > 0, { message: 'Nada para actualizar.' });

export const esquemaAdminEditarPerfil = z
  .object({
    nome: nome.optional(),
    celular: celular.optional(),
    nivel: z.enum(['estudante', 'professor']).optional(),
    classe: classe.optional(),
    escola: texto(2, 120, 'Escola').optional(),
  })
  .strict()
  .refine((o) => Object.keys(o).length > 0, { message: 'Nada para actualizar.' });

export const esquemaErroEstudo = z
  .object({
    chave: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{3,80}$/, 'Chave inválida.'),
    classe,
    trimestre: texto(2, 40, 'Trimestre').default(''),
    tema: texto(2, 200, 'Tema'),
    subtema: texto(2, 240, 'Subtema'),
    enunciado: texto(3, 800, 'Pergunta'),
    respostaUtilizador: texto(1, 300, 'Resposta do utilizador'),
    respostaCorrecta: texto(1, 300, 'Resposta correcta'),
    explicacao: texto(3, 1200, 'Explicação'),
  })
  .strict();

export const esquemaProgresso = z
  .object({
    classe,
    trimestre: z.string().max(80).transform(limpar).pipe(z.string().max(40)).optional().default(''),
    tema: texto(2, 220, 'Tema'),
    subtema: z.string().max(480).transform(limpar).pipe(z.string().max(240)).optional().default(''),
    acertos: z.coerce.number().int().min(0).max(50),
    total: z.coerce.number().int().min(1).max(50),
  })
  .strict()
  .refine((d) => d.acertos <= d.total, { message: 'Os acertos não podem exceder o total de perguntas.' });

export function errosPorCampo(erro: z.ZodError): Record<string, string> {
  const campos: Record<string, string> = {};
  for (const issue of erro.issues) {
    const chave = String(issue.path[0] ?? 'geral');
    if (!campos[chave]) campos[chave] = issue.message;
  }
  return campos;
}
