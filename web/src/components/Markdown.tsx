import { Fragment, type ReactNode } from 'react';

/**
 * Renderizador de Markdown SEGURO (sem dangerouslySetInnerHTML).
 * Suporta: # ## ###, parágrafos, listas (- e 1.), citações (>), **negrito**,
 * *itálico*, `código` e [ligações](https://...). Tudo é texto → imune a XSS.
 */

function emLinha(texto: string, chave: string): ReactNode[] {
  const partes: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|\*[^*\s][^*]*\*)/g;
  let ultimo = 0;
  let i = 0;
  let m: RegExpExecArray | null;

  while ((m = re.exec(texto)) !== null) {
    if (m.index > ultimo) partes.push(texto.slice(ultimo, m.index));
    const t = m[0];
    const k = `${chave}-${i++}`;
    if (t.startsWith('**')) partes.push(<strong key={k}>{t.slice(2, -2)}</strong>);
    else if (t.startsWith('`')) partes.push(<code key={k}>{t.slice(1, -1)}</code>);
    else if (t.startsWith('[')) {
      const l = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t);
      const url = l?.[2] ?? '';
      if (l && /^https:\/\/[^\s]+$/i.test(url)) {
        partes.push(
          <a key={k} href={url} target="_blank" rel="noopener noreferrer nofollow">
            {l[1]}
          </a>
        );
      } else partes.push(l?.[1] ?? t);
    } else partes.push(<em key={k}>{t.slice(1, -1)}</em>);
    ultimo = m.index + t.length;
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo));
  return partes;
}

export default function Markdown({ texto }: { texto: string }) {
  const linhas = texto.replace(/\r\n?/g, '\n').split('\n');
  const blocos: ReactNode[] = [];
  let paragrafo: string[] = [];
  let lista: { tipo: 'ul' | 'ol'; itens: string[] } | null = null;

  const fecharParagrafo = () => {
    if (paragrafo.length) {
      const k = `p${blocos.length}`;
      blocos.push(<p key={k}>{emLinha(paragrafo.join(' '), k)}</p>);
      paragrafo = [];
    }
  };
  const fecharLista = () => {
    if (lista) {
      const k = `l${blocos.length}`;
      const itens = lista.itens.map((it, j) => <li key={`${k}-${j}`}>{emLinha(it, `${k}-${j}`)}</li>);
      blocos.push(lista.tipo === 'ul' ? <ul key={k}>{itens}</ul> : <ol key={k}>{itens}</ol>);
      lista = null;
    }
  };

  for (const bruta of linhas) {
    const linha = bruta.trim();
    const k = `b${blocos.length}`;

    if (!linha) {
      fecharParagrafo();
      fecharLista();
      continue;
    }

    const titulo = /^(#{1,3})\s+(.*)$/.exec(linha);
    if (titulo) {
      fecharParagrafo();
      fecharLista();
      const nivel = titulo[1].length;
      const conteudo = emLinha(titulo[2], k);
      blocos.push(nivel === 1 ? <h2 key={k}>{conteudo}</h2> : nivel === 2 ? <h3 key={k}>{conteudo}</h3> : <h4 key={k}>{conteudo}</h4>);
      continue;
    }

    const citacao = /^>\s?(.*)$/.exec(linha);
    if (citacao) {
      fecharParagrafo();
      fecharLista();
      blocos.push(<blockquote key={k}>{emLinha(citacao[1], k)}</blockquote>);
      continue;
    }

    const itemUl = /^[-*]\s+(.*)$/.exec(linha);
    const itemOl = /^\d+[.)]\s+(.*)$/.exec(linha);
    if (itemUl || itemOl) {
      fecharParagrafo();
      const tipo = itemUl ? 'ul' : 'ol';
      if (lista && lista.tipo !== tipo) fecharLista();
      if (!lista) lista = { tipo, itens: [] };
      lista.itens.push((itemUl ?? itemOl)![1]);
      continue;
    }

    fecharLista();
    paragrafo.push(linha);
  }
  fecharParagrafo();
  fecharLista();

  return <div className="markdown">{blocos.map((b, i) => <Fragment key={i}>{b}</Fragment>)}</div>;
}
