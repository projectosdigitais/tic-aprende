import { Fragment, type ReactNode } from 'react';

/**
 * Renderizador Markdown limpo e 100% imune a XSS (sem dangerouslySetInnerHTML).
 * Oculta completamente marcadores `**`, renderiza negrito/itálico/código/blocos
 * e remove quaisquer asteriscos soltos que possam vir de formatação inconsistente.
 */

function limparSoltos(s: string): string {
  return s.replace(/\*\*/g, '');
}

function renderizarLinha(texto: string, chave: string): ReactNode[] {
  const partes: ReactNode[] = [];
  const re = /(\*\*[^*]+?\*\*|`[^`]+?`|\[[^\]]+?\]\([^)\s]+?\)|\*[^*\s][^*]*?\*)/g;
  let ultimo = 0;
  let i = 0;
  let m: RegExpExecArray | null;

  while ((m = re.exec(texto)) !== null) {
    if (m.index > ultimo) partes.push(limparSoltos(texto.slice(ultimo, m.index)));
    const t = m[0];
    const k = `${chave}-${i++}`;

    if (t.startsWith('**') && t.endsWith('**')) {
      partes.push(<strong key={k}>{limparSoltos(t.slice(2, -2))}</strong>);
    } else if (t.startsWith('`') && t.endsWith('`')) {
      partes.push(<code key={k}>{t.slice(1, -1)}</code>);
    } else if (t.startsWith('[')) {
      const l = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t);
      const url = l?.[2] ?? '';
      if (l && /^https:\/\/[^\s]+$/i.test(url)) {
        partes.push(
          <a key={k} href={url} target="_blank" rel="noopener noreferrer nofollow">
            {limparSoltos(l[1])}
          </a>
        );
      } else {
        partes.push(limparSoltos(l?.[1] ?? t));
      }
    } else if (t.startsWith('*') && t.endsWith('*')) {
      partes.push(<em key={k}>{limparSoltos(t.slice(1, -1))}</em>);
    } else {
      partes.push(limparSoltos(t));
    }
    ultimo = m.index + t.length;
  }
  if (ultimo < texto.length) partes.push(limparSoltos(texto.slice(ultimo)));
  return partes;
}

export default function Markdown({ texto }: { texto: string }) {
  const linhas = String(texto || '').replace(/\r\n?/g, '\n').split('\n');
  const blocos: ReactNode[] = [];
  let paragrafo: string[] = [];
  let lista: { tipo: 'ul' | 'ol'; itens: string[] } | null = null;
  let emCodigo = false;
  let langCodigo = '';
  let linhasCodigo: string[] = [];

  const fecharParagrafo = () => {
    if (paragrafo.length) {
      const k = `p${blocos.length}`;
      blocos.push(<p key={k}>{renderizarLinha(paragrafo.join(' '), k)}</p>);
      paragrafo = [];
    }
  };

  const fecharLista = () => {
    if (lista) {
      const k = `l${blocos.length}`;
      const itens = lista.itens.map((it, j) => <li key={`${k}-${j}`}>{renderizarLinha(it, `${k}-${j}`)}</li>);
      blocos.push(lista.tipo === 'ul' ? <ul key={k}>{itens}</ul> : <ol key={k}>{itens}</ol>);
      lista = null;
    }
  };

  for (const bruta of linhas) {
    const trimmed = bruta.trim();
    const k = `b${blocos.length}`;

    if (trimmed.startsWith('```')) {
      fecharParagrafo();
      fecharLista();
      if (!emCodigo) {
        emCodigo = true;
        langCodigo = trimmed.slice(3).trim();
        linhasCodigo = [];
      } else {
        blocos.push(
          <pre key={k} className="md-codigo" data-lang={langCodigo || undefined}>
            <code>{linhasCodigo.join('\n')}</code>
          </pre>
        );
        emCodigo = false;
        langCodigo = '';
        linhasCodigo = [];
      }
      continue;
    }

    if (emCodigo) {
      linhasCodigo.push(bruta);
      continue;
    }

    if (!trimmed) {
      fecharParagrafo();
      fecharLista();
      continue;
    }

    const titulo = /^(#{1,4})\s+(.*)$/.exec(trimmed);
    if (titulo) {
      fecharParagrafo();
      fecharLista();
      const nivel = titulo[1].length;
      const conteudo = renderizarLinha(titulo[2], k);
      if (nivel <= 2) blocos.push(<h3 key={k}>{conteudo}</h3>);
      else blocos.push(<h4 key={k}>{conteudo}</h4>);
      continue;
    }

    const citacao = /^>\s?(.*)$/.exec(trimmed);
    if (citacao) {
      fecharParagrafo();
      fecharLista();
      blocos.push(<blockquote key={k}>{renderizarLinha(citacao[1], k)}</blockquote>);
      continue;
    }

    const itemUl = /^[-•*]\s+(.*)$/.exec(trimmed);
    const itemOl = /^\d+[.)]\s+(.*)$/.exec(trimmed);
    if (itemUl || itemOl) {
      fecharParagrafo();
      const tipo = itemUl ? 'ul' : 'ol';
      if (lista && lista.tipo !== tipo) fecharLista();
      if (!lista) lista = { tipo, itens: [] };
      lista.itens.push((itemUl ?? itemOl)![1]);
      continue;
    }

    fecharLista();
    paragrafo.push(trimmed);
  }

  fecharParagrafo();
  fecharLista();
  if (emCodigo && linhasCodigo.length) {
    blocos.push(
      <pre key="code-end" className="md-codigo">
        <code>{linhasCodigo.join('\n')}</code>
      </pre>
    );
  }

  return <div className="markdown">{blocos.map((b, i) => <Fragment key={i}>{b}</Fragment>)}</div>;
}
