/**
 * Sanitização e validação rigorosa no cliente (complementa a validação Zod dos Workers).
 */

const RE_CONTROLO = /[\u0000-\u001F\u007F]/g;
const RE_TAGS = /[<>]/g;
const RE_NOME = /^[\p{L}\p{M}' .-]+$/u;
const RE_EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i;

export function sanitizarTexto(valor: string, maxLen = 120): string {
  return valor
    .normalize('NFC')
    .replace(RE_CONTROLO, '')
    .replace(RE_TAGS, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizarInputVivo(valor: string, maxLen = 120): string {
  return valor.replace(RE_CONTROLO, '').replace(RE_TAGS, '').slice(0, maxLen);
}

export function limparCelular(valor: string): string {
  const apenas = valor.replace(/[^\d+]/g, '');
  const comMais = apenas.startsWith('+') ? '+' + apenas.slice(1).replace(/\+/g, '') : apenas.replace(/\+/g, '');
  return comMais.slice(0, 16);
}

export function validarNome(valor: string): string | null {
  const s = sanitizarTexto(valor, 80);
  if (s.length < 3) return 'Escreva o seu nome completo (mínimo 3 letras).';
  if (!RE_NOME.test(s)) return 'Use apenas letras, espaços, hífen ou apóstrofo.';
  return null;
}

export function validarCelular(valor: string): string | null {
  const limpo = limparCelular(valor);
  if (!/^\+?[0-9]{9,15}$/.test(limpo)) return 'Indique um número válido (ex.: +258 84 123 4567).';
  return null;
}

export function validarEscola(valor: string): string | null {
  const s = sanitizarTexto(valor, 120);
  if (s.length < 2) return 'Indique o nome da escola (mínimo 2 caracteres).';
  return null;
}

export function validarEmail(valor: string): string | null {
  const s = valor.trim().toLowerCase();
  if (!RE_EMAIL.test(s)) return 'Introduza um endereço de email válido.';
  return null;
}

export interface ForcaSenha {
  pontuacao: 0 | 1 | 2 | 3;
  rotulo: string;
  valido: boolean;
  regras: { tamanho: boolean; letra: boolean; numero: boolean };
}

export function avaliarForcaSenha(senha: string): ForcaSenha {
  const tamanho = senha.length >= 8;
  const letra = /[A-Za-z]/.test(senha);
  const numero = /\d/.test(senha);
  const extra = /[^A-Za-z0-9]/.test(senha) || senha.length >= 12;
  const ok = tamanho && letra && numero;
  let pontuacao: 0 | 1 | 2 | 3 = 0;
  if (senha.length > 0) pontuacao = 1;
  if (ok) pontuacao = 2;
  if (ok && extra) pontuacao = 3;
  const rotulo = pontuacao === 0 ? '' : pontuacao === 1 ? 'Fraca' : pontuacao === 2 ? 'Boa' : 'Forte';
  return { pontuacao, rotulo, valido: ok, regras: { tamanho, letra, numero } };
}
