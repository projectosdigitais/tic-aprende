'use client';

import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMagnifyingGlass,
  faEye,
  faDownload,
  faSpinner,
  faCloudArrowUp,
  faArrowUpRightFromSquare,
} from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import CapaPdf from '@/components/CapaPdf';
import Modal from '@/components/Modal';
import { Aviso, SkeletonLista, Vazio } from '@/components/Estados';
import { obterPdfBiblioteca, ErroApi } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { CLASSES } from '@/lib/util';
import type { Livro } from '@/lib/tipos';

type CategoriaFiltro = 'todas' | 'manual' | 'programa' | 'guia';

function Biblioteca() {
  const [filtroClasse, setFiltroClasse] = useState<number | null>(null);
  const [categoria, setCategoria] = useState<CategoriaFiltro>('todas');
  const [busca, setBusca] = useState('');

  const [acaoEmCurso, setAcaoEmCurso] = useState<string | null>(null);
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ titulo: string; url: string; caminho: string } | null>(null);

  const params = new URLSearchParams();
  if (filtroClasse) params.set('classe', String(filtroClasse));
  if (categoria !== 'todas') params.set('categoria', categoria);
  const qs = params.toString();

  const { dados, erro, carregando, repetir } = useApi<{ configurado: boolean; livros: Livro[] }>(
    qs ? `/livros?${qs}` : '/livros',
    'biblioteca'
  );

  // Liberta memória do Blob URL ao fechar o pré-visualizador
  useEffect(() => {
    return () => {
      if (preview?.url) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  const termo = busca.trim().toLowerCase();
  const livros = (dados?.livros ?? []).filter(
    (l) =>
      !termo ||
      l.titulo.toLowerCase().includes(termo) ||
      l.descricao.toLowerCase().includes(termo) ||
      l.autor.toLowerCase().includes(termo)
  );

  async function preVisualizar(livro: Livro) {
    if (!livro.caminho || acaoEmCurso) return;
    setAcaoEmCurso(`ver:${livro.id}`);
    setErroAcao(null);
    try {
      const blob = await obterPdfBiblioteca(livro.caminho, 'ver');
      const url = URL.createObjectURL(blob);
      setPreview((ant) => {
        if (ant?.url) URL.revokeObjectURL(ant.url);
        return { titulo: livro.titulo, url, caminho: livro.caminho! };
      });
    } catch (e) {
      setErroAcao(e instanceof ErroApi ? e.message : 'Não foi possível pré-visualizar este PDF.');
    } finally {
      setAcaoEmCurso(null);
    }
  }

  async function baixar(livro: Livro) {
    if (!livro.caminho || acaoEmCurso) return;
    setAcaoEmCurso(`baixar:${livro.id}`);
    setErroAcao(null);
    try {
      const blob = await obterPdfBiblioteca(livro.caminho, 'baixar');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const nomeLimpo = livro.caminho.split('/').pop() || `${livro.titulo}.pdf`;
      a.download = nomeLimpo.endsWith('.pdf') ? nomeLimpo : `${nomeLimpo}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) {
      setErroAcao(e instanceof ErroApi ? e.message : 'Não foi possível transferir este PDF.');
    } finally {
      setAcaoEmCurso(null);
    }
  }

  function fecharPreview() {
    if (preview?.url) URL.revokeObjectURL(preview.url);
    setPreview(null);
  }

  return (
    <AppShell titulo="Biblioteca Digital" subtitulo="Manuais e programas oficiais de TIC em PDF" voltarPara="/dashboard/">
      <div className="input-wrap busca-box">
        <FontAwesomeIcon icon={faMagnifyingGlass} className="input-icone" />
        <input
          type="search"
          placeholder="Pesquisar manual, programa ou autor…"
          maxLength={80}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      {/* Filtro por Categoria */}
      <div className="bib-categorias" role="tablist" aria-label="Categorias da biblioteca">
        {(
          [
            { id: 'todas', rotulo: 'Todos' },
            { id: 'manual', rotulo: 'Manuais' },
            { id: 'programa', rotulo: 'Programas' },
            { id: 'guia', rotulo: 'Guias' },
          ] as { id: CategoriaFiltro; rotulo: string }[]
        ).map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={categoria === cat.id}
            className={`pill-cat${categoria === cat.id ? ' activo' : ''}`}
            onClick={() => setCategoria(cat.id)}
          >
            {cat.rotulo}
          </button>
        ))}
      </div>

      {/* Filtro por Classe */}
      <div className="pills-classes pills-classes--scroll">
        <button
          type="button"
          className={`pill-classe${filtroClasse === null ? ' activo' : ''}`}
          onClick={() => setFiltroClasse(null)}
        >
          Todas
        </button>
        {CLASSES.map((c) => (
          <button
            key={c}
            type="button"
            className={`pill-classe${filtroClasse === c ? ' activo' : ''}`}
            onClick={() => setFiltroClasse(c)}
          >
            {c}ª Classe
          </button>
        ))}
      </div>

      {/* Aviso elegante caso o Supabase ainda esteja pronto a receber credenciais */}
      {!carregando && dados && !dados.configurado && (
        <div className="bib-aviso-supa">
          <FontAwesomeIcon icon={faCloudArrowUp} />
          <div>
            <strong>Biblioteca pronta para os seus PDFs no Supabase</strong>
            <p>
              Assim que adicionar os ficheiros no bucket <code>biblioteca</code> do Supabase e definir as credenciais no
              Worker dedicado, a primeira página de cada PDF será exibida automaticamente como capa com pré-visualização
              e download.
            </p>
          </div>
        </div>
      )}

      {erroAcao && <Aviso mensagem={erroAcao} />}
      {carregando && <SkeletonLista quantidade={4} />}
      {erro && <Aviso mensagem={erro} aoRepetir={repetir} />}

      {!carregando && !erro && livros.length === 0 && (
        <Vazio titulo="Nenhum material encontrado" texto="Tente outro filtro de classe, categoria ou termo de pesquisa." />
      )}

      {!carregando && livros.length > 0 && (
        <div className="grelha-livros">
          {livros.map((l) => {
            const aVer = acaoEmCurso === `ver:${l.id}`;
            const aBaixar = acaoEmCurso === `baixar:${l.id}`;
            return (
              <article key={l.id} className="card-livro">
                {/* Usa a primeira página do PDF como capa automaticamente */}
                <CapaPdf caminho={l.caminho} disponivel={l.disponivel} classe={l.classe} categoria={l.categoria} />

                <div className="card-livro__corpo">
                  <div className="card-livro__meta">
                    <span className="badge badge--azul">{l.classe ? `${l.classe}ª Classe` : 'Geral'}</span>
                    <span className="badge badge--neutro">
                      {l.categoria === 'programa' ? 'Programa' : l.categoria === 'guia' ? 'Guia' : 'Manual'}
                    </span>
                    {l.tamanho_kb && <small className="card-livro__tam">{l.tamanho_kb >= 1024 ? `${(l.tamanho_kb / 1024).toFixed(1)} MB` : `${l.tamanho_kb} KB`}</small>}
                  </div>
                  <h3>{l.titulo}</h3>
                  <p>{l.descricao}</p>
                  <small className="card-livro__autor">{l.autor}</small>

                  {l.disponivel && l.caminho ? (
                    <div className="card-livro__accoes">
                      <button
                        type="button"
                        className="btn btn--contorno btn--sm"
                        disabled={Boolean(acaoEmCurso)}
                        onClick={() => preVisualizar(l)}
                      >
                        {aVer ? <FontAwesomeIcon icon={faSpinner} spin /> : <FontAwesomeIcon icon={faEye} />}{' '}
                        Pré-visualizar
                      </button>
                      <button
                        type="button"
                        className="btn btn--primario btn--sm"
                        disabled={Boolean(acaoEmCurso)}
                        onClick={() => baixar(l)}
                      >
                        {aBaixar ? <FontAwesomeIcon icon={faSpinner} spin /> : <FontAwesomeIcon icon={faDownload} />}{' '}
                        Baixar
                      </button>
                    </div>
                  ) : (
                    <span className="card-livro__brevemente">PDF em preparação no Supabase</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal de Pré-visualização de PDF */}
      <Modal aberto={Boolean(preview)} aoFechar={fecharPreview} titulo={preview?.titulo ?? 'Pré-visualização'} variante="largo">
        {preview && (
          <div className="pdf-preview">
            <div className="pdf-preview__barra">
              <a
                href={preview.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--contorno btn--sm"
              >
                <FontAwesomeIcon icon={faArrowUpRightFromSquare} /> Abrir em ecrã inteiro
              </a>
              <a
                href={preview.url}
                download={preview.caminho.split('/').pop() || 'documento.pdf'}
                className="btn btn--primario btn--sm"
              >
                <FontAwesomeIcon icon={faDownload} /> Baixar PDF
              </a>
            </div>
            <iframe src={preview.url} title={preview.titulo} className="pdf-preview__frame" />
          </div>
        )}
      </Modal>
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
