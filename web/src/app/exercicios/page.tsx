'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBolt, faSliders, faCheck, faRotate } from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import ScannerExercicios from '@/components/ScannerExercicios';
import QuizInteractivo from '@/components/QuizInteractivo';
import { Aviso, Skeleton, SkeletonLista, Vazio } from '@/components/Estados';
import { useAuth } from '@/context/AuthContext';
import { apiConteudos, ErroApi } from '@/lib/api';
import { CLASSES } from '@/lib/util';
import type { PerguntaGerada, TemaFiltro, UnidadeFiltro } from '@/lib/tipos';

function GeradorExercicios() {
  const { perfil } = useAuth();
  const qClasse = Number(useSearchParams().get('classe'));
  const classeInicial = CLASSES.includes(qClasse as (typeof CLASSES)[number]) ? qClasse : (perfil?.classe ?? 7);

  const [classe, setClasse] = useState<number>(classeInicial);
  const [classeExpandida, setClasseExpandida] = useState(false);

  const [unidades, setUnidades] = useState<UnidadeFiltro[]>([]);
  const [unidadeSel, setUnidadeSel] = useState<number | null>(null);
  const [unidadesExpandidas, setUnidadesExpandidas] = useState(true);

  const [temas, setTemas] = useState<TemaFiltro[]>([]);
  const [temaSel, setTemaSel] = useState<string | null>(null);
  const [temasExpandidos, setTemasExpandidos] = useState(true);

  const [totalDisponivel, setTotalDisponivel] = useState<number>(0);
  const [aContar, setAContar] = useState<boolean>(true);
  const [quantidade, setQuantidade] = useState<number>(5);

  const [carregando, setCarregando] = useState(true);
  const [aEscanear, setAEscanear] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<PerguntaGerada[] | null>(null);

  // 1) Carrega Unidades da classe escolhida
  useEffect(() => {
    const ctrl = new AbortController();
    setCarregando(true);
    setErro(null);
    setUnidadeSel(null);
    setUnidadesExpandidas(true);
    setTemas([]);
    setTemaSel(null);
    setTemasExpandidos(true);
    setQuiz(null);
    apiConteudos<{ unidades: UnidadeFiltro[] }>(`/filtros/unidades?classe=${classe}`, { sinal: ctrl.signal })
      .then((r) => setUnidades(r.unidades))
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar unidades temáticas.');
      })
      .finally(() => !ctrl.signal.aborted && setCarregando(false));
    return () => ctrl.abort();
  }, [classe]);

  // 2) Carrega Temas quando uma Unidade é escolhida
  useEffect(() => {
    if (unidadeSel === null) {
      setTemas([]);
      setTemaSel(null);
      return;
    }
    const ctrl = new AbortController();
    setTemaSel(null);
    setTemasExpandidos(true);
    apiConteudos<{ temas: TemaFiltro[] }>(`/filtros/temas?classe=${classe}&unidades=${unidadeSel}`, {
      sinal: ctrl.signal,
    })
      .then((r) => setTemas(r.temas))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [classe, unidadeSel]);

  // 3) Consulta a contagem EXACTA de questões disponíveis para os filtros actuais
  useEffect(() => {
    const ctrl = new AbortController();
    setAContar(true);
    apiConteudos<{ totalDisponivel: number }>('/exercicios/contagem', {
      metodo: 'POST',
      corpo: {
        classe,
        unidades: unidadeSel !== null ? [unidadeSel] : undefined,
        temas: temaSel ? [temaSel] : undefined,
      },
      sinal: ctrl.signal,
    })
      .then((r) => {
        const disp = r.totalDisponivel ?? 0;
        setTotalDisponivel(disp);
        const max = Math.min(50, disp);
        setQuantidade((q) => {
          if (max <= 0) return 0;
          if (q < 1) return Math.min(5, max);
          return Math.min(q, max);
        });
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setTotalDisponivel(0);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setAContar(false);
      });
    return () => ctrl.abort();
  }, [classe, unidadeSel, temaSel]);

  const maxPermitido = Math.min(50, totalDisponivel);
  const presetsDisponiveis = [3, 5, 10, 15, 20].filter((n) => n < maxPermitido);
  const unidadeActiva = unidades.find((u) => u.numero === unidadeSel);

  async function gerar() {
    if (maxPermitido <= 0) return;
    const qtdSegura = Math.max(1, Math.min(maxPermitido, quantidade));
    setQuantidade(qtdSegura);
    setAEscanear(true);
    setErro(null);
    const t0 = Date.now();
    try {
      const r = await apiConteudos<{ perguntas: PerguntaGerada[] }>('/exercicios/gerar', {
        metodo: 'POST',
        corpo: {
          classe,
          unidades: unidadeSel !== null ? [unidadeSel] : undefined,
          temas: temaSel ? [temaSel] : undefined,
          quantidade: qtdSegura,
        },
      });
      const falta = Math.max(0, 1400 - (Date.now() - t0));
      if (falta > 0) await new Promise((ok) => setTimeout(ok, falta));
      setQuiz(r.perguntas);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível preparar os exercícios.');
    } finally {
      setAEscanear(false);
    }
  }

  return (
    <AppShell
      titulo="Exercícios Oficiais"
      subtitulo="Questões do programa curricular com nota 0–20"
      voltarPara="/dashboard/"
    >
      {aEscanear && <ScannerExercicios quantidade={quantidade} />}

      {quiz ? (
        <QuizInteractivo perguntas={quiz} aoReiniciar={gerar} aoFechar={() => setQuiz(null)} />
      ) : (
        <section className="painel-filtros">
          {/* Passo 1: Classe (recolhível) */}
          <div className="filtro-passo">
            <div className="filtro-passo__cabeca filtro-passo__cabeca--split">
              <div className="filtro-passo__esq">
                <span className={`filtro-num${!classeExpandida ? ' concluido' : ''}`}>
                  {!classeExpandida ? <FontAwesomeIcon icon={faCheck} /> : '1'}
                </span>
                <div>
                  <h2>Classe</h2>
                  {classeExpandida && <p>Questões oficiais baseadas no programa curricular</p>}
                </div>
              </div>
              {!classeExpandida && (
                <button type="button" className="btn-alterar-filtro" onClick={() => setClasseExpandida(true)}>
                  <FontAwesomeIcon icon={faRotate} /> Trocar
                </button>
              )}
            </div>

            {classeExpandida ? (
              <div className="pills-classes">
                {CLASSES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`pill-classe${classe === c ? ' activo' : ''}`}
                    onClick={() => {
                      setClasse(c);
                      setClasseExpandida(false);
                    }}
                  >
                    {c}ª Classe
                  </button>
                ))}
              </div>
            ) : (
              <div className="filtro-seleccionado">
                <strong>{classe}ª Classe</strong>
                <small>Programa Oficial de TIC</small>
              </div>
            )}
          </div>

          {/* Passo 2: Unidade Temática (opcional, oculta as outras ao escolher) */}
          <div className="filtro-passo">
            <div className="filtro-passo__cabeca filtro-passo__cabeca--split">
              <div className="filtro-passo__esq">
                <span className={`filtro-num${unidadeActiva && !unidadesExpandidas ? ' concluido' : ''}`}>
                  {unidadeActiva && !unidadesExpandidas ? <FontAwesomeIcon icon={faCheck} /> : '2'}
                </span>
                <div>
                  <h2>Unidade Temática (opcional)</h2>
                  {unidadesExpandidas && <p>Escolha uma unidade ou deixe todas da {classe}ª Classe</p>}
                </div>
              </div>
              {unidadeActiva && !unidadesExpandidas && (
                <div className="filtro-atalhos">
                  <button
                    type="button"
                    className="btn-alterar-filtro"
                    onClick={() => setUnidadesExpandidas(true)}
                  >
                    <FontAwesomeIcon icon={faRotate} /> Trocar
                  </button>
                  <button
                    type="button"
                    className="btn-alterar-filtro"
                    onClick={() => {
                      setUnidadeSel(null);
                      setUnidadesExpandidas(true);
                    }}
                  >
                    Todas
                  </button>
                </div>
              )}
            </div>

            {carregando ? (
              <SkeletonLista quantidade={2} />
            ) : unidades.length === 0 ? (
              <Vazio titulo="Sem conteúdos nesta classe" texto="Ainda não existem questões publicadas para esta classe." />
            ) : !unidadesExpandidas && unidadeActiva ? (
              <div className="filtro-seleccionado">
                <span className="badge badge--suave">{unidadeActiva.trimestre}</span>
                <strong>
                  Unidade {unidadeActiva.numero}: {unidadeActiva.titulo}
                </strong>
              </div>
            ) : (
              <div className="grelha-unidades">
                {unidades.map((u) => {
                  const sel = unidadeSel === u.numero;
                  return (
                    <button
                      key={u.numero}
                      type="button"
                      className={`card-filtro${sel ? ' activo' : ''}`}
                      onClick={() => {
                        setUnidadeSel(u.numero);
                        setUnidadesExpandidas(false);
                      }}
                    >
                      <div className="card-filtro__topo">
                        <span className="badge badge--suave">{u.trimestre}</span>
                        <small>{u.total_subtemas} subtemas</small>
                      </div>
                      <strong>
                        Unidade {u.numero}: {u.titulo}
                      </strong>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Passo 3: Tema (opcional, oculta os outros ao escolher) */}
          {temas.length > 0 && (
            <div className="filtro-passo animar-entrada">
              <div className="filtro-passo__cabeca filtro-passo__cabeca--split">
                <div className="filtro-passo__esq">
                  <span className={`filtro-num${temaSel && !temasExpandidos ? ' concluido' : ''}`}>
                    {temaSel && !temasExpandidos ? <FontAwesomeIcon icon={faCheck} /> : '3'}
                  </span>
                  <div>
                    <h2>Tema (opcional)</h2>
                    {temasExpandidos && <p>Foque num tema específico ou mantenha toda a unidade</p>}
                  </div>
                </div>
                {temaSel && !temasExpandidos && (
                  <div className="filtro-atalhos">
                    <button type="button" className="btn-alterar-filtro" onClick={() => setTemasExpandidos(true)}>
                      <FontAwesomeIcon icon={faRotate} /> Trocar
                    </button>
                    <button
                      type="button"
                      className="btn-alterar-filtro"
                      onClick={() => {
                        setTemaSel(null);
                        setTemasExpandidos(true);
                      }}
                    >
                      Todos
                    </button>
                  </div>
                )}
              </div>

              {!temasExpandidos && temaSel ? (
                <div className="filtro-seleccionado">
                  <strong>{temaSel}</strong>
                </div>
              ) : (
                <div className="grelha-temas">
                  {temas.map((t) => (
                    <button
                      key={t.tema}
                      type="button"
                      className={`chip-tema${temaSel === t.tema ? ' activo' : ''}`}
                      onClick={() => {
                        setTemaSel(t.tema);
                        setTemasExpandidos(false);
                      }}
                    >
                      <span>
                        <strong>{t.tema}</strong>
                        <small>
                          {t.total_subtemas} {t.total_subtemas === 1 ? 'subtema' : 'subtemas'}
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Passo 4: Número de questões (estritamente limitado ao totalDisponivel!) */}
          <div className="filtro-passo">
            <div className="filtro-passo__cabeca">
              <span className="filtro-num">
                <FontAwesomeIcon icon={faSliders} />
              </span>
              <div>
                <h2>Número de questões</h2>
                {aContar ? (
                  <Skeleton largura="210px" altura="14px" />
                ) : (
                  <p>
                    Existem <strong>{totalDisponivel}</strong>{' '}
                    {totalDisponivel === 1 ? 'questão oficial disponível' : 'questões oficiais disponíveis'} para esta
                    selecção (máximo permitido: <strong>{maxPermitido}</strong>).
                  </p>
                )}
              </div>
            </div>

            {!aContar && maxPermitido > 0 && (
              <div className="seletor-qtd">
                {presetsDisponiveis.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`pill-qtd${quantidade === n ? ' activo' : ''}`}
                    onClick={() => setQuantidade(n)}
                  >
                    {n} questões
                  </button>
                ))}
                <button
                  type="button"
                  className={`pill-qtd${quantidade === maxPermitido ? ' activo' : ''}`}
                  onClick={() => setQuantidade(maxPermitido)}
                >
                  Máximo ({maxPermitido})
                </button>
                <label className="qtd-manual">
                  <span>Escolher (1–{maxPermitido}):</span>
                  <input
                    type="number"
                    min={1}
                    max={maxPermitido}
                    value={quantidade}
                    onChange={(e) => {
                      const bruto = Number(e.target.value);
                      if (!Number.isFinite(bruto)) return;
                      setQuantidade(Math.max(1, Math.min(maxPermitido, Math.trunc(bruto))));
                    }}
                  />
                </label>
              </div>
            )}
          </div>

          {erro && <Aviso mensagem={erro} />}

          <button
            type="button"
            className="btn btn--primario btn--bloco"
            disabled={aContar || maxPermitido <= 0 || quantidade < 1}
            onClick={gerar}
          >
            <FontAwesomeIcon icon={faBolt} /> Iniciar exercício ({quantidade}{' '}
            {quantidade === 1 ? 'questão oficial' : 'questões oficiais'})
          </button>
        </section>
      )}
    </AppShell>
  );
}

export default function PaginaExercicios() {
  return (
    <RotaProtegida>
      <Suspense fallback={<div className="shell-skeleton"><SkeletonLista quantidade={3} /></div>}>
        <GeradorExercicios />
      </Suspense>
    </RotaProtegida>
  );
}
