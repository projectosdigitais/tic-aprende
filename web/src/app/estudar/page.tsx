'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSliders,
  faBookOpen,
  faFileLines,
  faBullseye,
  faLightbulb,
  faBolt,
  faCheckSquare,
  faSquare,
  faCheckDouble,
  faEraser,
  faMagnifyingGlassPlus,
  faMagnifyingGlassMinus,
  faChevronDown,
  faChevronUp,
} from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import Markdown from '@/components/Markdown';
import ScannerExercicios from '@/components/ScannerExercicios';
import QuizInteractivo from '@/components/QuizInteractivo';
import { Aviso, SkeletonLista, Vazio } from '@/components/Estados';
import { useAuth } from '@/context/AuthContext';
import { apiConteudos, ErroApi } from '@/lib/api';
import { CLASSES } from '@/lib/util';
import type { ConteudoSubtema, PerguntaGerada, SubtemaFiltro, TemaFiltro, UnidadeFiltro } from '@/lib/tipos';

function EstudarCascata() {
  const { perfil } = useAuth();
  const qClasse = Number(useSearchParams().get('classe'));
  const classeInicial = CLASSES.includes(qClasse as (typeof CLASSES)[number]) ? qClasse : (perfil?.classe ?? 7);

  // Estado dos filtros em cascata
  const [classe, setClasse] = useState<number>(classeInicial);
  const [unidades, setUnidades] = useState<UnidadeFiltro[]>([]);
  const [unidadesSel, setUnidadesSel] = useState<number[]>([]);
  const [temas, setTemas] = useState<TemaFiltro[]>([]);
  const [temasSel, setTemasSel] = useState<string[]>([]);
  const [subtemas, setSubtemas] = useState<SubtemaFiltro[]>([]);
  const [subtemasSel, setSubtemasSel] = useState<number[]>([]);

  const [carregandoUnid, setCarregandoUnid] = useState(true);
  const [carregandoTemas, setCarregandoTemas] = useState(false);
  const [carregandoSubs, setCarregandoSubs] = useState(false);
  const [carregandoConteudo, setCarregandoConteudo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Estado dos conteúdos carregados + controles de sistema
  const [conteudos, setConteudos] = useState<ConteudoSubtema[]>([]);
  const [totalPerguntasDisp, setTotalPerguntasDisp] = useState(0);
  const [filtrosAbertos, setFiltrosAbertos] = useState(true);
  const [apenasResumo, setApenasResumo] = useState(false);
  const [mostrarObjectivos, setMostrarObjectivos] = useState(true);
  const [mostrarSugestoes, setMostrarSugestoes] = useState(false);
  const [escalaFonte, setEscalaFonte] = useState<number>(100);

  // Estado do gerador aleatório de exercícios (com Scanner!)
  const [qtdPerguntas, setQtdPerguntas] = useState<number>(5);
  const [aEscanear, setAEscanear] = useState(false);
  const [quizPerguntas, setQuizPerguntas] = useState<PerguntaGerada[] | null>(null);

  // 1) Carrega Unidades Temáticas quando a Classe muda
  useEffect(() => {
    const ctrl = new AbortController();
    setCarregandoUnid(true);
    setErro(null);
    setUnidades([]);
    setUnidadesSel([]);
    setTemas([]);
    setTemasSel([]);
    setSubtemas([]);
    setSubtemasSel([]);
    setConteudos([]);
    setQuizPerguntas(null);
    setFiltrosAbertos(true);

    apiConteudos<{ unidades: UnidadeFiltro[] }>(`/filtros/unidades?classe=${classe}`, { sinal: ctrl.signal })
      .then((r) => setUnidades(r.unidades))
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar unidades.');
      })
      .finally(() => !ctrl.signal.aborted && setCarregandoUnid(false));
    return () => ctrl.abort();
  }, [classe]);

  // 2) Carrega Temas quando Unidades seleccionadas mudam
  useEffect(() => {
    if (unidadesSel.length === 0) {
      setTemas([]);
      setTemasSel([]);
      setSubtemas([]);
      setSubtemasSel([]);
      return;
    }
    const ctrl = new AbortController();
    setCarregandoTemas(true);
    setTemasSel([]);
    setSubtemas([]);
    setSubtemasSel([]);

    apiConteudos<{ temas: TemaFiltro[] }>(
      `/filtros/temas?classe=${classe}&unidades=${unidadesSel.join(',')}`,
      { sinal: ctrl.signal }
    )
      .then((r) => setTemas(r.temas))
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar temas.');
      })
      .finally(() => !ctrl.signal.aborted && setCarregandoTemas(false));
    return () => ctrl.abort();
  }, [classe, unidadesSel]);

  // 3) Carrega Subtemas quando Temas seleccionados mudam
  useEffect(() => {
    if (temasSel.length === 0) {
      setSubtemas([]);
      setSubtemasSel([]);
      return;
    }
    const ctrl = new AbortController();
    setCarregandoSubs(true);
    setSubtemasSel([]);

    apiConteudos<{ subtemas: SubtemaFiltro[] }>('/filtros/subtemas', {
      metodo: 'POST',
      corpo: { classe, unidades: unidadesSel, temas: temasSel },
      sinal: ctrl.signal,
    })
      .then((r) => setSubtemas(r.subtemas))
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar subtemas.');
      })
      .finally(() => !ctrl.signal.aborted && setCarregandoSubs(false));
    return () => ctrl.abort();
  }, [classe, unidadesSel, temasSel]);

  const toggleUnidade = (n: number) =>
    setUnidadesSel((prev) => (prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n]));

  const toggleTema = (t: string) =>
    setTemasSel((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  const toggleSubtema = (id: number) =>
    setSubtemasSel((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  // 4) Carregar conteúdos completos + resumos dos subtemas marcados
  async function carregarConteudos() {
    if (subtemasSel.length === 0) return;
    setCarregandoConteudo(true);
    setErro(null);
    setQuizPerguntas(null);
    try {
      const r = await apiConteudos<{ itens: ConteudoSubtema[]; totalPerguntasDisponiveis: number }>('/estudar', {
        metodo: 'POST',
        corpo: { classe, subtemaIds: subtemasSel },
      });
      setConteudos(r.itens);
      setTotalPerguntasDisp(r.totalPerguntasDisponiveis);
      setQtdPerguntas(Math.min(5, Math.max(1, r.totalPerguntasDisponiveis)));
      setApenasResumo(false);
      setFiltrosAbertos(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível carregar os conteúdos.');
    } finally {
      setCarregandoConteudo(false);
    }
  }

  // 5) Gerar exercícios aleatórios com animação Scanner
  async function gerarExercicios() {
    if (subtemasSel.length === 0) return;
    setAEscanear(true);
    setErro(null);
    const inicio = Date.now();
    try {
      const r = await apiConteudos<{ perguntas: PerguntaGerada[] }>('/exercicios/gerar', {
        metodo: 'POST',
        corpo: { classe, subtemaIds: subtemasSel, quantidade: qtdPerguntas },
      });
      // Garante pelo menos 1.5s de animação scanner suave
      const falta = Math.max(0, 1500 - (Date.now() - inicio));
      if (falta > 0) await new Promise((ok) => setTimeout(ok, falta));
      setQuizPerguntas(r.perguntas);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível gerar os exercícios.');
    } finally {
      setAEscanear(false);
    }
  }

  const opcoesQtd = [3, 5, 10, 15].filter((n) => n < totalPerguntasDisp);

  return (
    <AppShell titulo="Estudar Conteúdo" subtitulo={`${classe}ª Classe · Filtros em cascata`} voltarPara="/dashboard/">
      {aEscanear && <ScannerExercicios quantidade={qtdPerguntas} />}

      {/* Barra recolhível dos filtros quando já existem conteúdos */}
      {conteudos.length > 0 && !quizPerguntas && (
        <button type="button" className="barra-filtros-toggle" onClick={() => setFiltrosAbertos((v) => !v)}>
          <span>
            <FontAwesomeIcon icon={faSliders} /> Filtros activos: <strong>{classe}ª Classe</strong> ·{' '}
            {conteudos.length} {conteudos.length === 1 ? 'subtema' : 'subtemas'}
          </span>
          <FontAwesomeIcon icon={filtrosAbertos ? faChevronUp : faChevronDown} />
        </button>
      )}

      {/* PAINEL DE FILTROS EM CASCATA */}
      {filtrosAbertos && !quizPerguntas && (
        <section className="painel-filtros">
          {/* Passo 1: Classe */}
          <div className="filtro-passo">
            <div className="filtro-passo__cabeca">
              <span className="filtro-num">1</span>
              <div>
                <h2>Seleccione a Classe</h2>
                <p>Escolha o nível de ensino (1º ou 2º Ciclo)</p>
              </div>
            </div>
            <div className="pills-classes">
              {CLASSES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`pill-classe${classe === c ? ' activo' : ''}`}
                  onClick={() => setClasse(c)}
                >
                  {c}ª Classe
                </button>
              ))}
            </div>
          </div>

          {/* Passo 2: Unidades Temáticas */}
          <div className="filtro-passo">
            <div className="filtro-passo__cabeca">
              <span className="filtro-num">2</span>
              <div>
                <h2>Unidades Temáticas disponíveis</h2>
                <p>Seleccione uma ou mais unidades da {classe}ª Classe</p>
              </div>
            </div>

            {carregandoUnid ? (
              <SkeletonLista quantidade={3} />
            ) : unidades.length === 0 ? (
              <Vazio titulo="Sem unidades publicadas" texto="Sincronize os conteúdos desta classe a partir da planilha." />
            ) : (
              <div className="grelha-unidades">
                {unidades.map((u) => {
                  const sel = unidadesSel.includes(u.numero);
                  return (
                    <button
                      key={u.numero}
                      type="button"
                      className={`card-filtro${sel ? ' activo' : ''}`}
                      onClick={() => toggleUnidade(u.numero)}
                    >
                      <div className="card-filtro__topo">
                        <span className="badge badge--suave">{u.trimestre}</span>
                        <FontAwesomeIcon icon={sel ? faCheckSquare : faSquare} className="card-filtro__check" />
                      </div>
                      <strong>Unidade {u.numero}: {u.titulo}</strong>
                      <small>{u.total_temas} temas · {u.total_subtemas} subtemas</small>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Passo 3: Temas */}
          {unidadesSel.length > 0 && (
            <div className="filtro-passo animar-entrada">
              <div className="filtro-passo__cabeca">
                <span className="filtro-num">3</span>
                <div>
                  <h2>Seleccione o Tema</h2>
                  <p>Pode escolher um ou vários temas</p>
                </div>
              </div>

              {carregandoTemas ? (
                <SkeletonLista quantidade={2} />
              ) : (
                <div className="grelha-temas">
                  {temas.map((t) => {
                    const sel = temasSel.includes(t.tema);
                    return (
                      <button
                        key={`${t.numero_unidade_tematica}-${t.tema}`}
                        type="button"
                        className={`chip-tema${sel ? ' activo' : ''}`}
                        onClick={() => toggleTema(t.tema)}
                      >
                        <FontAwesomeIcon icon={sel ? faCheckSquare : faSquare} />
                        <span>
                          <strong>{t.tema}</strong>
                          <small>{t.total_subtemas} {t.total_subtemas === 1 ? 'subtema' : 'subtemas'}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Passo 4: Subtemas (múltipla marcação) */}
          {temasSel.length > 0 && (
            <div className="filtro-passo animar-entrada">
              <div className="filtro-passo__cabeca filtro-passo__cabeca--split">
                <div className="filtro-passo__esq">
                  <span className="filtro-num">4</span>
                  <div>
                    <h2>Marque os Subtemas</h2>
                    <p>Marque quantos subtemas quiser estudar agora</p>
                  </div>
                </div>
                {subtemas.length > 0 && (
                  <div className="filtro-atalhos">
                    <button
                      type="button"
                      className="btn btn--fantasma btn--sm"
                      onClick={() => setSubtemasSel(subtemas.map((s) => s.id))}
                    >
                      <FontAwesomeIcon icon={faCheckDouble} /> Todos
                    </button>
                    <button
                      type="button"
                      className="btn btn--fantasma btn--sm"
                      onClick={() => setSubtemasSel([])}
                    >
                      <FontAwesomeIcon icon={faEraser} /> Limpar
                    </button>
                  </div>
                )}
              </div>

              {carregandoSubs ? (
                <SkeletonLista quantidade={3} />
              ) : (
                <ul className="lista-subtemas">
                  {subtemas.map((s) => {
                    const marcado = subtemasSel.includes(s.id);
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          className={`item-subtema${marcado ? ' marcado' : ''}`}
                          onClick={() => toggleSubtema(s.id)}
                        >
                          <FontAwesomeIcon icon={marcado ? faCheckSquare : faSquare} className="item-subtema__check" />
                          <span className="item-subtema__texto">
                            <strong>{s.subtema}</strong>
                            <small>{s.tema} · {s.trimestre}</small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="filtro-rodape">
                <button
                  type="button"
                  className="btn btn--primario btn--lg btn--bloco"
                  disabled={subtemasSel.length === 0 || carregandoConteudo}
                  onClick={carregarConteudos}
                >
                  <FontAwesomeIcon icon={faBookOpen} />{' '}
                  {carregandoConteudo
                    ? 'A preparar conteúdos…'
                    : `Estudar ${subtemasSel.length} ${subtemasSel.length === 1 ? 'subtema seleccionado' : 'subtemas seleccionados'}`}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {erro && <Aviso mensagem={erro} />}

      {carregandoConteudo && <SkeletonLista quantidade={3} />}

      {/* MODO QUIZ (quando gerou exercícios a partir dos conteúdos estudados) */}
      {quizPerguntas && (
        <QuizInteractivo
          perguntas={quizPerguntas}
          aoReiniciar={gerarExercicios}
          aoFechar={() => setQuizPerguntas(null)}
        />
      )}

      {/* ÁREA DE ESTUDO: CONTEÚDOS + BOTÃO "VER APENAS RESUMO" + BOTÕES DE SISTEMA */}
      {!quizPerguntas && conteudos.length > 0 && (
        <div className="estudo-layout animar-entrada">
          {/* Barra lateral / superior de botões do sistema */}
          <aside className="estudo-toolbar" aria-label="Controlos de leitura">
            <div className="toolbar-grupo">
              <span className="toolbar-rotulo">Modo de leitura</span>
              <button
                type="button"
                className={`btn-sistema${!apenasResumo ? ' activo' : ''}`}
                onClick={() => setApenasResumo(false)}
              >
                <FontAwesomeIcon icon={faBookOpen} /> Conteúdo completo
              </button>
              <button
                type="button"
                className={`btn-sistema${apenasResumo ? ' activo' : ''}`}
                onClick={() => setApenasResumo(true)}
              >
                <FontAwesomeIcon icon={faFileLines} /> Ver apenas resumo
              </button>
            </div>

            <div className="toolbar-grupo">
              <span className="toolbar-rotulo">Secções</span>
              <button
                type="button"
                className={`btn-sistema${mostrarObjectivos ? ' activo' : ''}`}
                onClick={() => setMostrarObjectivos((v) => !v)}
              >
                <FontAwesomeIcon icon={faBullseye} /> Objectivos
              </button>
              <button
                type="button"
                className={`btn-sistema${mostrarSugestoes ? ' activo' : ''}`}
                onClick={() => setMostrarSugestoes((v) => !v)}
              >
                <FontAwesomeIcon icon={faLightbulb} /> Sugestões
              </button>
            </div>

            <div className="toolbar-grupo toolbar-fonte">
              <span className="toolbar-rotulo">Letra ({escalaFonte}%)</span>
              <div className="toolbar-fonte__btns">
                <button
                  type="button"
                  className="btn-sistema"
                  onClick={() => setEscalaFonte((s) => Math.max(85, s - 10))}
                  aria-label="Diminuir letra"
                >
                  <FontAwesomeIcon icon={faMagnifyingGlassMinus} /> A-
                </button>
                <button
                  type="button"
                  className="btn-sistema"
                  onClick={() => setEscalaFonte((s) => Math.min(130, s + 10))}
                  aria-label="Aumentar letra"
                >
                  <FontAwesomeIcon icon={faMagnifyingGlassPlus} /> A+
                </button>
              </div>
            </div>
          </aside>

          {/* Artigos dos subtemas seleccionados */}
          <div className="estudo-lista" style={{ fontSize: `${escalaFonte}%` }}>
            {conteudos.map((item, idx) => (
              <article key={item.id} className="card-estudo">
                <header className="card-estudo__cabeca">
                  <div className="card-estudo__badges">
                    <span className="badge badge--verde">{item.classe}ª Classe</span>
                    <span className="badge badge--neutro">{item.trimestre}</span>
                    <span className="badge badge--suave">Unidade {item.numero_unidade_tematica}</span>
                  </div>
                  <p className="card-estudo__tema">
                    <strong>{item.tema}</strong>
                  </p>
                  <h2 className="card-estudo__subtema">
                    {idx + 1}. {item.subtema}
                  </h2>
                </header>

                {mostrarObjectivos && item.objectivos && (
                  <div className="caixa-pedagogica caixa-pedagogica--obj">
                    <h4>
                      <FontAwesomeIcon icon={faBullseye} /> Objectivos de aprendizagem
                    </h4>
                    <Markdown texto={item.objectivos} />
                  </div>
                )}

                {apenasResumo ? (
                  <div className="caixa-pedagogica caixa-pedagogica--resumo">
                    <h4>
                      <FontAwesomeIcon icon={faFileLines} /> Resumo essencial
                    </h4>
                    <Markdown texto={item.resumo} />
                  </div>
                ) : (
                  <>
                    <div className="card-estudo__corpo">
                      <Markdown texto={item.conteudos} />
                    </div>
                    {item.resumo && (
                      <div className="caixa-pedagogica caixa-pedagogica--resumo">
                        <h4>
                          <FontAwesomeIcon icon={faFileLines} /> Resumo
                        </h4>
                        <Markdown texto={item.resumo} />
                      </div>
                    )}
                  </>
                )}

                {mostrarSugestoes && item.sugestoes && (
                  <div className="caixa-pedagogica caixa-pedagogica--sug">
                    <h4>
                      <FontAwesomeIcon icon={faLightbulb} /> Sugestão para aprender melhor
                    </h4>
                    <Markdown texto={item.sugestoes} />
                  </div>
                )}
              </article>
            ))}

            {/* BLOCO INTERACTIVO: TESTAR OS MEUS CONHECIMENTOS */}
            {totalPerguntasDisp > 0 && (
              <section className="card-testar">
                <div className="card-testar__cabeca">
                  <span className="card-testar__icone">
                    <FontAwesomeIcon icon={faBolt} />
                  </span>
                  <div>
                    <h3>Testar os meus conhecimentos</h3>
                    <p>
                      Existem <strong>{totalPerguntasDisp} perguntas</strong> disponíveis no D1 para os{' '}
                      <strong>{conteudos.length}</strong> {conteudos.length === 1 ? 'subtema carregado' : 'subtemas carregados'}.
                      Escolha quantas quer responder:
                    </p>
                  </div>
                </div>

                <div className="seletor-qtd">
                  {opcoesQtd.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`pill-qtd${qtdPerguntas === n ? ' activo' : ''}`}
                      onClick={() => setQtdPerguntas(n)}
                    >
                      {n} perguntas
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`pill-qtd${qtdPerguntas === totalPerguntasDisp ? ' activo' : ''}`}
                    onClick={() => setQtdPerguntas(totalPerguntasDisp)}
                  >
                    Todas ({totalPerguntasDisp})
                  </button>
                  <label className="qtd-manual">
                    <span>Personalizar:</span>
                    <input
                      type="number"
                      min={1}
                      max={Math.min(50, totalPerguntasDisp)}
                      value={qtdPerguntas}
                      onChange={(e) => {
                        const v = Math.max(1, Math.min(Math.min(50, totalPerguntasDisp), Number(e.target.value) || 1));
                        setQtdPerguntas(v);
                      }}
                    />
                  </label>
                </div>

                <button type="button" className="btn btn--primario btn--lg btn--bloco" onClick={gerarExercicios}>
                  <FontAwesomeIcon icon={faBolt} /> Gerar {qtdPerguntas} {qtdPerguntas === 1 ? 'exercício aleatório' : 'exercícios aleatórios'}
                </button>
              </section>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function PaginaEstudar() {
  return (
    <RotaProtegida>
      <Suspense fallback={<div className="shell-skeleton"><SkeletonLista quantidade={3} /></div>}>
        <EstudarCascata />
      </Suspense>
    </RotaProtegida>
  );
}
