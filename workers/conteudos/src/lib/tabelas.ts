/** Allowlist estática — impede qualquer injecção de nome de tabela no SQL. */
const TABELAS_CLASSE: Record<number, string> = {
  7: 'classe_7',
  8: 'classe_8',
  9: 'classe_9',
  10: 'classe_10',
  11: 'classe_11',
  12: 'classe_12',
};

export const TITULOS_UNIDADES: Record<number, Record<number, string>> = {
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

export function tabelaDaClasse(classe: number): string | null {
  return Object.prototype.hasOwnProperty.call(TABELAS_CLASSE, classe) ? TABELAS_CLASSE[classe] : null;
}

export function tituloUnidade(classe: number, numero: number, personalizado?: string): string {
  const p = (personalizado ?? '').trim();
  if (p) return p;
  return TITULOS_UNIDADES[classe]?.[numero] ?? `Unidade Temática ${numero}`;
}

export function inteiroEntre(valor: string | undefined, min: number, max: number): number | null {
  if (!valor || !/^\d{1,9}$/.test(valor)) return null;
  const n = Number(valor);
  return n >= min && n <= max ? n : null;
}

export function urlSegura(valor: unknown): string | null {
  if (typeof valor !== 'string' || valor.length === 0 || valor.length > 2048) return null;
  try {
    const u = new URL(valor);
    return u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}
