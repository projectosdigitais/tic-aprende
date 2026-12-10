'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import RotaProtegida from '@/components/RotaProtegida';
import Estrutura from '@/components/Estrutura';
import Markdown from '@/components/Markdown';
import { Aviso, Carregador } from '@/components/Estados';
import { IconeRelogio } from '@/components/Icones';
import { useApi } from '@/lib/useApi';
import type { Licao } from '@/lib/tipos';

type Ligacao = { slug: string; titulo: string } | null;
type Resposta = { licao: Licao; anterior: Ligacao; seguinte: Ligacao };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function VerLicao() {
  const id = useSearchParams().get('id') ?? '';
  const valido = SLUG.test(id) && id.length <= 120;
  const { dados, erro, carregando, repetir } = useApi<Resposta>(valido ? `/licoes/${id}` : null);
  const l = dados?.licao;

  return (
    <Estrutura
      titulo={l ? (l.tema || l.unidade) : 'Lição'}
      subtitulo={l ? `${l.classe}ª Classe${l.trimestre ? ` · ${l.trimestre}` : ''}` : undefined}
      voltarPara={l ? `/aprender/${l.classe}/` : '/dashboard/'}
    >
      {!valido && <Aviso mensagem="Lição inválida." />}
      {carregando && <Carregador />}
      {erro && <Aviso mensagem={erro} aoRepetir={repetir} />}

      {l && dados && (
        <>
          <div className="licao__cabeca">
            <span className="etiqueta">{l.classe}ª Classe</span>
            {l.trimestre && <span className="etiqueta">{l.trimestre}</span>}
            {l.unidade_numero && <span className="etiqueta">Unidade {l.unidade_numero}</span>}
            <span className="meta">
              <IconeRelogio /> {l.duracao_min} min de leitura
            </span>
          </div>

          <h2 className="licao__titulo-principal">{l.subtema || l.titulo}</h2>

          {l.objectivos && (
            <section className="bloco-didactico bloco-didactico--objectivos">
              <h3>Objectivos de aprendizagem</h3>
              <Markdown texto={l.objectivos} />
            </section>
          )}

          <article className="folha">
            <Markdown texto={l.conteudo} />
          </article>

          {l.resumo && (
            <section className="bloco-didactico bloco-didactico--resumo">
              <h3>Resumo</h3>
              <Markdown texto={l.resumo} />
            </section>
          )}

          {l.sugestoes && (
            <section className="bloco-didactico bloco-didactico--sugestoes">
              <h3>Sugestões para aprender melhor</h3>
              <Markdown texto={l.sugestoes} />
            </section>
          )}

          <nav className="paginacao" aria-label="Lições">
            {dados.anterior && (
              <Link href={`/aprender/licao/?id=${dados.anterior.slug}`}>
                <small>← Anterior</small>
                {dados.anterior.titulo}
              </Link>
            )}
            {dados.seguinte && (
              <Link href={`/aprender/licao/?id=${dados.seguinte.slug}`} className="seguinte">
                <small>Seguinte →</small>
                {dados.seguinte.titulo}
              </Link>
            )}
          </nav>

          <Link href={`/exercicios/?classe=${l.classe}`} className="botao botao--mostarda botao--bloco mt">
            Testar o que aprendi
          </Link>
        </>
      )}
    </Estrutura>
  );
}

export default function PaginaLicao() {
  return (
    <RotaProtegida>
      <Suspense fallback={<Carregador />}>
        <VerLicao />
      </Suspense>
    </RotaProtegida>
  );
}
