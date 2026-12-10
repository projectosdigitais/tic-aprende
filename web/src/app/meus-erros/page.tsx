'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faLightbulb,
  faCheck,
  faXmark,
  faCircleCheck,
  faPenToSquare,
  faSpinner,
} from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import { Aviso, SkeletonLista, Vazio } from '@/components/Estados';
import { useApi } from '@/lib/useApi';
import { apiAuth } from '@/lib/api';
import { CLASSES } from '@/lib/util';
import type { ErroGuardado } from '@/lib/tipos';

function CadernoErros() {
  const { dados, erro, carregando, repetir } = useApi<{ erros: ErroGuardado[] }>('/meus-erros', 'auth');
  const [filtroClasse, setFiltroClasse] = useState<number | null>(null);
  const [removidos, setRemovidos] = useState<Record<string, boolean>>({});
  const [aRemover, setARemover] = useState<string | null>(null);
  const [abertas, setAbertas] = useState<Record<string, boolean>>({});

  const listaCompleta = (dados?.erros ?? []).filter((e) => !removidos[e.id]);
  const visiveis = filtroClasse ? listaCompleta.filter((e) => e.classe === filtroClasse) : listaCompleta;

  async function marcarDominado(id: string) {
    setARemover(id);
    try {
      await apiAuth(`/meus-erros/${encodeURIComponent(id)}`, { metodo: 'DELETE' });
      setRemovidos((p) => ({ ...p, [id]: true }));
    } catch {
      /* mantém na lista em caso de falha */
    } finally {
      setARemover(null);
    }
  }

  return (
    <AppShell
      titulo="Meus Erros"
      subtitulo="Revê as perguntas que erraste e compreende a explicação"
      voltarPara="/dashboard/"
    >
      <div className="pills-classes pills-classes--scroll">
        <button type="button" className={`pill-classe${filtroClasse === null ? ' activo' : ''}`} onClick={() => setFiltroClasse(null)}>
          Todas ({listaCompleta.length})
        </button>
        {CLASSES.map((c) => {
          const qtd = listaCompleta.filter((e) => e.classe === c).length;
          return (
            <button key={c} type="button" className={`pill-classe${filtroClasse === c ? ' activo' : ''}`} onClick={() => setFiltroClasse(c)}>
              {c}ª {qtd > 0 ? `(${qtd})` : ''}
            </button>
          );
        })}
      </div>

      {carregando && <SkeletonLista quantidade={3} />}
      {erro && <Aviso mensagem={erro} aoRepetir={repetir} />}

      {!carregando && !erro && visiveis.length === 0 && (
        <Vazio
          titulo={listaCompleta.length === 0 ? 'Nenhum erro registado!' : 'Sem erros nesta classe'}
          texto={
            listaCompleta.length === 0
              ? 'Sempre que errares uma pergunta nos exercícios, ela aparece aqui com a explicação para poderes rever.'
              : 'Óptimo sinal! Experimenta praticar mais exercícios ou escolhe outra classe.'
          }
          accao={
            <Link href="/exercicios/" className="btn btn--primario">
              <FontAwesomeIcon icon={faPenToSquare} /> Iniciar exercícios
            </Link>
          }
        />
      )}

      <div className="lista-erros">
        {visiveis.map((item) => {
          const aberta = abertas[item.id] !== false; // explicação visível por padrão para estudo imediato
          return (
            <article key={item.id} className="card-erro">
              <div className="card-erro__cabeca">
                <div className="card-estudo__badges">
                  <span className="badge badge--verde">{item.classe}ª Classe</span>
                  {item.trimestre && <span className="badge badge--neutro">{item.trimestre}</span>}
                </div>
                <button
                  type="button"
                  className="btn btn--fantasma btn--sm"
                  disabled={aRemover === item.id}
                  onClick={() => marcarDominado(item.id)}
                >
                  {aRemover === item.id ? (
                    <FontAwesomeIcon icon={faSpinner} spin />
                  ) : (
                    <>
                      <FontAwesomeIcon icon={faCircleCheck} /> Já aprendi
                    </>
                  )}
                </button>
              </div>

              <p className="card-erro__meta">
                <strong>{item.tema}</strong> · {item.subtema}
              </p>
              <h3 className="card-erro__enunciado">{item.enunciado}</h3>

              <div className="card-erro__comparacao">
                <div className="comp-item comp-item--erro">
                  <FontAwesomeIcon icon={faXmark} />
                  <span>
                    <small>A tua resposta</small>
                    <strong>{item.respostaUtilizador}</strong>
                  </span>
                </div>
                <div className="comp-item comp-item--ok">
                  <FontAwesomeIcon icon={faCheck} />
                  <span>
                    <small>Resposta correcta</small>
                    <strong>{item.respostaCorrecta}</strong>
                  </span>
                </div>
              </div>

              {item.explicacao && (
                <div className="card-erro__exp-wrap">
                  <button
                    type="button"
                    className="link-inline"
                    onClick={() => setAbertas((p) => ({ ...p, [item.id]: !aberta }))}
                  >
                    <FontAwesomeIcon icon={faLightbulb} /> {aberta ? 'Ocultar explicação' : 'Ver explicação'}
                  </button>
                  {aberta && <p className="card-erro__exp">{item.explicacao}</p>}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </AppShell>
  );
}

export default function PaginaMeusErros() {
  return (
    <RotaProtegida>
      <CadernoErros />
    </RotaProtegida>
  );
}
