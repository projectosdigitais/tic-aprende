import { z } from 'zod';

/** Remove caracteres de controlo e < >, normaliza espaços. */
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

export const esquemaRespostas = z
  .object({
    respostas: z
      .record(z.string().regex(/^\d{1,9}$/), z.number().int().positive().max(2_000_000_000))
      .refine((r) => Object.keys(r).length <= 200, 'Demasiadas respostas.'),
  })
  .strict();

export function errosPorCampo(erro: z.ZodError): Record<string, string> {
  const campos: Record<string, string> = {};
  for (const issue of erro.issues) {
    const chave = String(issue.path[0] ?? 'geral');
    if (!campos[chave]) campos[chave] = issue.message;
  }
  return campos;
}
