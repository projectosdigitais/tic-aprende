'use client';

import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBook, faArrowUpRightFromSquare, faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import { Aviso, SkeletonLista, Vazio } from '@/components/Estados';
import { useApi } from '@/lib/useApi';
import { CLASSES } from '@/lib/util';
import type { Livro } from '@/lib/tipos';

function Biblioteca() {
  const [filtro, setFiltro] = useState<number | null>(null);
  const [busca, setBusca] = useState('');
  const { dados, erro, carregando, repetir } = useApi<{ livros: Livro[] }>(
    filtro ? `/livros?classe=${filtro}` : '/livros',
    'conteudos'
  );

  const termo = busca.trim().toLowerCase();
  const livros = (dados?.livros ?? []).filter(
    (l) => !termo || l.titulo.toLowerCase().includes(termo) || l.descricao.toLowerCase().includes(termo)
  );

  return (
    <AppShell titulo="Biblioteca" subtitulo="Manuais digitais e guias de apoio de TIC" voltarPara="/dashboard/">
      <div className="input-wrap busca-box">
        <FontAwesomeIcon icon={faMagnifyingGlass} className="input-icone" />
        <input
          type="search"
          placeholder="Pesquisar manual ou tema…"
          maxLength={80}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      <div className="pills-classes pills-classes--scroll">
        <button type="button" className={`pill-classe${filtro === null ? ' activo' : ''}`} onClick={() => setFiltro(null)}>
          Todas
        </button>
        {CLASSES.map((c) => (
          <button key={c} type="button" className={`pill-classe${filtro === c ? ' activo' : ''}`} onClick={() => setFiltro(c)}>
            {c}ª Classe
          </button>
        ))}
      </div>

      {carregando && <SkeletonLista quantidade={4} />}
      {erro && <Aviso mensagem={erro} aoRepetir={repetir} />}
      {!carregando && !erro && livros.length === 0 && (
        <Vazio titulo="Nenhum livro encontrado" texto="Tente outro filtro ou termo de pesquisa." />
      )}

      {!carregando && livros.length > 0 && (
        <div className="grelha-livros">
          {livros.map((l) => (
            <article key={l.id} className="card-livro">
              <div className="card-livro__capa">
                {l.capa_url && /^https:\/\//i.test(l.capa_url) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.capa_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
                ) : (
                  <div className="card-livro__placeholder">
                    <FontAwesomeIcon icon={faBook} />
                    <span>{l.classe ? `${l.classe}ª Classe` : 'Guia Geral'}</span>
                  </div>
                )}
              </div>
              <div className="card-livro__corpo">
                <span className="badge badge--suave">{l.classe ? `${l.classe}ª Classe` : 'Geral'}</span>
                <h3>{l.titulo}</h3>
                <p>{l.descricao}</p>
                <small>{l.autor}</small>
                {l.ficheiro_url && /^https:\/\//i.test(l.ficheiro_url) ? (
                  <a href={l.ficheiro_url} target="_blank" rel="noopener noreferrer" className="btn btn--primario btn--sm btn--bloco">
                    Abrir manual <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
                  </a>
                ) : (
                  <span className="btn btn--contorno btn--sm btn--bloco" aria-disabled>
                    PDF em preparação
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </AppShell>
  );
}

export default function PaginaBiblioteca() {
  return (
    <RotaProtegida>
      <Biblioteca />
    </RotaProtegida>
  );
}
