'use client';

import type { Livro } from '@/lib/tipos';
import { Vazio } from './Estados';

/** Grelha de livros. Links só abrem se forem https (validado também no Worker). */
export default function GrelhaLivros({ livros }: { livros: Livro[] }) {
  if (livros.length === 0) return <Vazio titulo="Nenhum livro disponível" texto="Novos livros serão adicionados em breve." />;

  return (
    <div className="grelha-livros">
      {livros.map((l) => (
        <article key={l.id} className="livro">
          <div className="livro__capa">
            {l.capa_url && /^https:\/\//i.test(l.capa_url) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={l.capa_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
            ) : (
              <strong>{l.titulo}</strong>
            )}
          </div>
          <div className="livro__corpo">
            <strong>{l.titulo}</strong>
            <small>
              {l.classe ? `${l.classe}ª Classe` : 'Geral'} · {l.autor}
            </small>
            {l.ficheiro_url && /^https:\/\//i.test(l.ficheiro_url) ? (
              <a href={l.ficheiro_url} target="_blank" rel="noopener noreferrer" className="botao botao--pequeno">
                Abrir
              </a>
            ) : (
              <span className="botao botao--contorno botao--pequeno" aria-disabled>
                Em breve
              </span>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
