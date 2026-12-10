import type { LinhaClasse } from '../types';

export interface OpcaoPergunta {
  codigo: string; // 'A' | 'B' | 'C' | 'D' | 'Verdadeiro' | 'Falso'
  texto: string;
}

export interface PerguntaInterna {
  chave: string; // ex: c7_12_1
  linhaId: number;
  numero: number;
  classe: number;
  trimestre: string;
  tema: string;
  subtema: string;
  tipo: 'multipla' | 'vf';
  enunciado: string;
  opcoes: OpcaoPergunta[];
  respostaCorrecta: string;
  textoRespostaCorrecta: string;
  explicacao: string;
}

function parseNumerado(txt: string): Record<number, string> {
  const mapa: Record<number, string> = {};
  let atual: number | null = null;
  for (const bruta of String(txt || '').split(/\r?\n/)) {
    const l = bruta.trim();
    if (!l) continue;
    const m = /^(\d+)\s*[.)\-:]\s*(.+)$/.exec(l);
    if (m) {
      atual = Number(m[1]);
      mapa[atual] = m[2].trim();
    } else if (atual !== null) {
      mapa[atual] += ' ' + l;
    }
  }
  return mapa;
}

/** Extrai perguntas estruturadas de uma linha da tabela classe_X. */
export function extrairPerguntas(linha: LinhaClasse): PerguntaInterna[] {
  const mp = parseNumerado(linha.perguntas);
  const mo = parseNumerado(linha.opcoes);
  const mr = parseNumerado(linha.respostas);
  const me = parseNumerado(linha.explicacao);

  const saida: PerguntaInterna[] = [];
  const nums = Object.keys(mp)
    .map(Number)
    .sort((a, b) => a - b);

  for (const n of nums) {
    const enunciado = mp[n];
    const opcBruto = mo[n];
    const respBruta = mr[n];
    const explicacao = me[n] ?? '';
    if (!enunciado || !opcBruto || !respBruta) continue;

    const partes = opcBruto
      .split(/\s*\|\s*/)
      .map((s) => s.trim())
      .filter(Boolean);

    const ehVF = partes.length === 2 && /verdadeiro/i.test(partes[0]) && /falso/i.test(partes[1]);
    if (ehVF) {
      const respNorm = respBruta.trim().toLowerCase().startsWith('v') ? 'Verdadeiro' : 'Falso';
      saida.push({
        chave: `c${linha.classe}_${linha.id}_${n}`,
        linhaId: linha.id,
        numero: n,
        classe: linha.classe,
        trimestre: linha.trimestre,
        tema: linha.tema,
        subtema: linha.subtema,
        tipo: 'vf',
        enunciado: enunciado.replace(/^\(V\/F\)\s*/i, '').trim(),
        opcoes: [
          { codigo: 'Verdadeiro', texto: 'Verdadeiro' },
          { codigo: 'Falso', texto: 'Falso' },
        ],
        respostaCorrecta: respNorm,
        textoRespostaCorrecta: respNorm,
        explicacao,
      });
      continue;
    }

    if (partes.length === 4) {
      const letras = ['A', 'B', 'C', 'D'];
      const letraResp = (respBruta.match(/[A-Da-d]/)?.[0] ?? 'A').toUpperCase();
      const opcoes: OpcaoPergunta[] = partes.map((p, i) => ({
        codigo: letras[i],
        texto: p.replace(/^[A-Da-d]\s*[).:-]\s*/, '').trim(),
      }));
      const certa = opcoes.find((o) => o.codigo === letraResp) ?? opcoes[0];
      saida.push({
        chave: `c${linha.classe}_${linha.id}_${n}`,
        linhaId: linha.id,
        numero: n,
        classe: linha.classe,
        trimestre: linha.trimestre,
        tema: linha.tema,
        subtema: linha.subtema,
        tipo: 'multipla',
        enunciado,
        opcoes,
        respostaCorrecta: certa.codigo,
        textoRespostaCorrecta: `${certa.codigo}) ${certa.texto}`,
        explicacao,
      });
    }
  }
  return saida;
}

/** Embaralhamento Fisher-Yates com aleatoriedade criptográfica. */
export function embaralhar<T>(lista: T[]): T[] {
  const arr = [...lista];
  const rand = new Uint32Array(arr.length);
  crypto.getRandomValues(rand);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rand[i] % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
