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
  faFilePdf,
  faChalkboardUser,
  faRotate,
  faSpinner,
  faCheck,
} from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import Markdown from '@/components/Markdown';
import ScannerExercicios from '@/components/ScannerExercicios';
import QuizInteractivo from '@/components/QuizInteractivo';
import { Aviso, SkeletonLista, Vazio } from '@/components/Estados';
import { useAuth } from '@/context/AuthContext';
import { apiConteudos, ErroApi } from '@/lib/api';
import { gerarPdfApontamentoProfessor } from '@/lib/gerarPdfProfessor';
import { CLASSES } from '@/lib/util';
import type { ConteudoSubtema, PerguntaGerada, SubtemaFiltro, TemaFiltro, UnidadeFiltro } from '@/lib/tipos';

function EstudarCascata() {
  const { perfil } = useAuth();
  const qClasseRaw = useSearchParams().get('classe');
  const qClasse = Number(qClasseRaw);
  const temClasseNaUrl = CLASSES.includes(qClasse as (typeof CLASSES)[number]);
  const ehProfessor = perfil?.nivel === 'professor';

  // Estado dos filtros em cascata (com recolhimento automático das opções não seleccionadas)
  const [classe, setClasse] = useState<number | null>(temClasseNaUrl ? qClasse : null);
  const [classeExpandida, setClasseExpandida] = useState<boolean>(!temClasseNaUrl);

  const [unidades, setUnidades] = useState<UnidadeFiltro[]>([]);
  const [unidadesSel, setUnidadesSel] = useState<number[]>([]);
  const [unidadesExpandidas, setUnidadesExpandidas] = useState<boolean>(true);

  const [temas, setTemas] = useState<TemaFiltro[]>([]);
  const [temasSel, setTemasSel] = useState<string[]>([]);
  const [temasExpandidos, setTemasExpandidos] = useState<boolean>(true);

  const [subtemas, setSubtemas] = useState<SubtemaFiltro[]>([]);
  const [subtemasSel, setSubtemasSel] = useState<number[]>([]);

  const [carregandoUnid, setCarregandoUnid] = useState(false);
  const [carregandoTemas, setCarregandoTemas] = useState(false);
  const [carregandoSubs, setCarregandoSubs] = useState(false);
  const [carregandoConteudo, setCarregandoConteudo] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Estado dos conteúdos carregados + controles de sistema
  const [conteudos, setConteudos] = useState<ConteudoSubtema[]>([]);
  const [totalPerguntasDisp, setTotalPerguntasDisp] = useState(0);
  const [filtrosAbertos, setFiltrosAbertos] = useState(true);
  const [apenasResumo, setApenasResumo] = useState(false);
  const [mostrarObjectivos, setMostrarObjectivos] = useState(true);
  const [mostrarSugestoes, setMostrarSugestoes] = useState(false);
  const [escalaFonte, setEscalaFonte] = useState<number>(100);

  // Estado dos exercícios curriculares (limite exacto de perguntas disponíveis)
  const [qtdPerguntas, setQtdPerguntas] = useState<number>(5);
  const [aEscanear, setAEscanear] = useState(false);
  const [quizPerguntas, setQuizPerguntas] = useState<PerguntaGerada[] | null>(null);

  // 1) Carrega Unidades Temáticas quando a Classe é seleccionada
  useEffect(() => {
    if (!classe) {
      setUnidades([]);
      setUnidadesSel([]);
      setTemas([]);
      setTemasSel([]);
      setSubtemas([]);
      setSubtemasSel([]);
      return;
    }
    const ctrl = new AbortController();
    setCarregandoUnid(true);
    setErro(null);
    setUnidades([]);
    setUnidadesSel([]);
    setUnidadesExpandidas(true);
    setTemas([]);
    setTemasSel([]);
    setTemasExpandidos(true);
    setSubtemas([]);
    setSubtemasSel([]);
    setConteudos([]);
    setQuizPerguntas(null);
    setFiltrosAbertos(true);

    apiConteudos<{ unidades: UnidadeFiltro[] }>(`/filtros/unidades?classe=${classe}`, { sinal: ctrl.signal })
      .then((r) => setUnidades(r.unidades))
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar unidades temáticas.');
      })
      .finally(() => !ctrl.signal.aborted && setCarregandoUnid(false));
    return () => ctrl.abort();
  }, [classe]);

  // 2) Carrega Temas quando a Unidade seleccionada muda
  useEffect(() => {
    if (!classe || unidadesSel.length === 0) {
      setTemas([]);
      setTemasSel([]);
      setSubtemas([]);
      setSubtemasSel([]);
      return;
    }
    const ctrl = new AbortController();
    setCarregandoTemas(true);
    setTemasSel([]);
    setTemasExpandidos(true);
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

  // 3) Carrega Subtemas quando o Tema seleccionado muda
  useEffect(() => {
    if (!classe || temasSel.length === 0) {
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

  // Ao escolher classe → oculta as outras automaticamente
  function escolherClasse(c: number) {
    setClasse(c);
    setClasseExpandida(false);
  }

  // Ao escolher unidade temática → oculta as outras automaticamente
  function escolherUnidade(n: number) {
    setUnidadesSel([n]);
    setUnidadesExpandidas(false);
  }

  // Ao escolher tema → oculta os outros automaticamente
  function escolherTema(t: string) {
    setTemasSel([t]);
    setTemasExpandidos(false);
  }

  const toggleSubtema = (id: number) =>
    setSubtemasSel((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  // 4) Carregar conteúdos completos + resumos dos subtemas marcados
  async function carregarConteudos() {
    if (!classe || subtemasSel.length === 0) return;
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

  // 5) Gerar exercícios oficiais do programa com limite exacto
  async function gerarExercicios() {
    if (!classe || subtemasSel.length === 0 || totalPerguntasDisp <= 0) return;
    const qtdSegura = Math.max(1, Math.min(totalPerguntasDisp, qtdPerguntas));
    setQtdPerguntas(qtdSegura);
    setAEscanear(true);
    setErro(null);
    const inicio = Date.now();
    try {
      const r = await apiConteudos<{ perguntas: PerguntaGerada[] }>('/exercicios/gerar', {
        metodo: 'POST',
        corpo: { classe, subtemaIds: subtemasSel, quantidade: qtdSegura },
      });
      const falta = Math.max(0, 1400 - (Date.now() - inicio));
      if (falta > 0) await new Promise((ok) => setTimeout(ok, falta));
      setQuizPerguntas(r.perguntas);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível gerar os exercícios.');
    } finally {
      setAEscanear(false);
    }
  }

  // Privilégio de Professor: Exportar apontamento em PDF com cabeçalho oficial TIC-APRENDE
  async function exportarPdfProfessor() {
    if (!perfil || conteudos.length === 0 || gerandoPdf) return;
    setGerandoPdf(true);
    setErro(null);
    try {
      await gerarPdfApontamentoProfessor(conteudos, perfil);
    } catch {
      setErro('Não foi possível gerar o PDF do apontamento. Tente novamente.');
    } finally {
      setGerandoPdf(false);
    }
  }

  const unidadeActiva = unidades.find((u) => unidadesSel.includes(u.numero));
  const temaActivo = temas.find((t) => temasSel.includes(t.tema));
  const maxPermitido = Math.min(50, totalPerguntasDisp);
  const opcoesQtd = [3, 5, 10, 15].filter((n) => n < maxPermitido);

  return (
    <AppShell
      titulo="Estudar Conteúdo"
      subtitulo={classe ? `${classe}ª Classe · Programa Oficial de TIC` : 'Seleccione a classe para começar'}
      voltarPara="/dashboard/"
    >
      {aEscanear && <ScannerExercicios quantidade={qtdPerguntas} />}

      {/* Barra recolhível quando já existem conteúdos carregados */}
      {conteudos.length > 0 && !quizPerguntas && (
        <button type="button" className="barra-filtros-toggle" onClick={() => setFiltrosAbertos((v) => !v)}>
          <span>
            <FontAwesomeIcon icon={faSliders} /> <strong>{classe}ª Classe</strong> · {conteudos.length}{' '}
            {conteudos.length === 1 ? 'subtema' : 'subtemas'}
          </span>
          <FontAwesomeIcon icon={filtrosAbertos ? faChevronUp : faChevronDown} />
        </button>
      )}

      {/* PAINEL DE FILTROS RECOLHÍVEIS EM CASCATA */}
      {filtrosAbertos && !quizPerguntas && (
        <section className="painel-filtros">
          {/* Passo 1: Classe (ao escolher, oculta as outras) */}
          <div className="filtro-passo">
            <div className="filtro-passo__cabeca filtro-passo__cabeca--split">
              <div className="filtro-passo__esq">
                <span className={`filtro-num${classe && !classeExpandida ? ' concluido' : ''}`}>
                  {classe && !classeExpandida ? <FontAwesomeIcon icon={faCheck} /> : '1'}
                </span>
                <div>
                  <h2>Classe</h2>
                  {!classe && <p>Escolha o nível de ensino (7ª à 12ª Classe)</p>}
                </div>
              </div>
              {classe && !classeExpandida && (
                <button
                  type="button"
                  className="btn-alterar-filtro"
                  onClick={() => setClasseExpandida(true)}
                >
                  <FontAwesomeIcon icon={faRotate} /> Trocar
                </button>
              )}
            </div>

            {classeExpandida || !classe ? (
              <div className="pills-classes">
                {CLASSES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`pill-classe${classe === c ? ' activo' : ''}`}
                    onClick={() => escolherClasse(c)}
                  >
                    {c}ª Classe
                  </button>
                ))}
              </div>
            ) : (
              <div className="filtro-seleccionado">
                <strong>{classe}ª Classe</strong>
                <small>{classe <= 9 ? '1º Ciclo do Ensino Secundário' : '2º Ciclo do Ensino Secundário'}</small>
              </div>
            )}
          </div>

          {/* Passo 2: Unidade Temática (ao escolher, oculta as outras) */}
          {classe && (
            <div className="filtro-passo animar-entrada">
              <div className="filtro-passo__cabeca filtro-passo__cabeca--split">
                <div className="filtro-passo__esq">
                  <span className={`filtro-num${unidadeActiva && !unidadesExpandidas ? ' concluido' : ''}`}>
                    {unidadeActiva && !unidadesExpandidas ? <FontAwesomeIcon icon={faCheck} /> : '2'}
                  </span>
                  <div>
                    <h2>Unidade Temática</h2>
                    {(!unidadeActiva || unidadesExpandidas) && (
                      <p>Seleccione a unidade da {classe}ª Classe</p>
                    )}
                  </div>
                </div>
                {unidadeActiva && !unidadesExpandidas && (
                  <button
                    type="button"
                    className="btn-alterar-filtro"
                    onClick={() => setUnidadesExpandidas(true)}
                  >
                    <FontAwesomeIcon icon={faRotate} /> Trocar
                  </button>
                )}
              </div>

              {carregandoUnid ? (
                <SkeletonLista quantidade={3} />
              ) : unidades.length === 0 ? (
                <Vazio titulo="Sem unidades publicadas" texto="Ainda não existem conteúdos sincronizados para esta classe." />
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
                    const sel = unidadesSel.includes(u.numero);
                    return (
                      <button
                        key={u.numero}
                        type="button"
                        className={`card-filtro${sel ? ' activo' : ''}`}
                        onClick={() => escolherUnidade(u.numero)}
                      >
                        <div className="card-filtro__topo">
                          <span className="badge badge--suave">{u.trimestre}</span>
                          <small>
                            {u.total_temas} {u.total_temas === 1 ? 'tema' : 'temas'}
                          </small>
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
          )}

          {/* Passo 3: Tema (ao escolher, oculta os outros) */}
          {unidadeActiva && (
            <div className="filtro-passo animar-entrada">
              <div className="filtro-passo__cabeca filtro-passo__cabeca--split">
                <div className="filtro-passo__esq">
                  <span className={`filtro-num${temaActivo && !temasExpandidos ? ' concluido' : ''}`}>
                    {temaActivo && !temasExpandidos ? <FontAwesomeIcon icon={faCheck} /> : '3'}
                  </span>
                  <div>
                    <h2>Tema</h2>
                    {(!temaActivo || temasExpandidos) && <p>Escolha o tema que deseja estudar</p>}
                  </div>
                </div>
                {temaActivo && !temasExpandidos && (
                  <button
                    type="button"
                    className="btn-alterar-filtro"
                    onClick={() => setTemasExpandidos(true)}
                  >
                    <FontAwesomeIcon icon={faRotate} /> Trocar
                  </button>
                )}
              </div>

              {carregandoTemas ? (
                <SkeletonLista quantidade={2} />
              ) : !temasExpandidos && temaActivo ? (
                <div className="filtro-seleccionado">
                  <strong>{temaActivo.tema}</strong>
                  <small>
                    {temaActivo.total_subtemas}{' '}
                    {temaActivo.total_subtemas === 1 ? 'subtema disponível' : 'subtemas disponíveis'}
                  </small>
                </div>
              ) : (
                <div className="grelha-temas">
                  {temas.map((t) => {
                    const sel = temasSel.includes(t.tema);
                    return (
                      <button
                        key={`${t.numero_unidade_tematica}-${t.tema}`}
                        type="button"
                        className={`chip-tema${sel ? ' activo' : ''}`}
                        onClick={() => escolherTema(t.tema)}
                      >
                        <span>
                          <strong>{t.tema}</strong>
                          <small>
                            {t.total_subtemas} {t.total_subtemas === 1 ? 'subtema' : 'subtemas'}
                          </small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Passo 4: Subtemas (múltipla marcação) */}
          {temaActivo && (
            <div className="filtro-passo animar-entrada">
              <div className="filtro-passo__cabeca filtro-passo__cabeca--split">
                <div className="filtro-passo__esq">
                  <span className="filtro-num">4</span>
                  <div>
                    <h2>Subtemas</h2>
                    <p>Marque um ou vários subtemas</p>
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
                            <small>{s.trimestre}</small>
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
                  className="btn btn--primario btn--bloco"
                  disabled={subtemasSel.length === 0 || carregandoConteudo}
                  onClick={carregarConteudos}
                >
                  <FontAwesomeIcon icon={faBookOpen} />{' '}
                  {carregandoConteudo
                    ? 'A preparar conteúdos…'
                    : `Estudar ${subtemasSel.length} ${subtemasSel.length === 1 ? 'subtema' : 'subtemas'}`}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {erro && <Aviso mensagem={erro} />}
      {carregandoConteudo && <SkeletonLista quantidade={3} />}

      {/* MODO QUIZ */}
      {quizPerguntas && (
        <QuizInteractivo
          perguntas={quizPerguntas}
          aoReiniciar={gerarExercicios}
          aoFechar={() => setQuizPerguntas(null)}
        />
      )}

      {/* ÁREA DE ESTUDO: CONTEÚDOS + PRIVILÉGIO PDF DO PROFESSOR + RESUMO */}
      {!quizPerguntas && conteudos.length > 0 && (
        <div className="estudo-layout animar-entrada">
          <aside className="estudo-toolbar" aria-label="Controlos de leitura">
            {/* Exportação de Apontamento em PDF — disponível para Estudantes e Professores */}
            <div className="toolbar-grupo toolbar-professor">
              <span className="toolbar-rotulo toolbar-rotulo--prof">
                <FontAwesomeIcon icon={ehProfessor ? faChalkboardUser : faFilePdf} />{' '}
                {ehProfessor ? 'Modo Professor · PDF' : 'Apontamento em PDF'}
              </span>
              <button
                type="button"
                className="btn btn--primario btn--sm btn--bloco"
                onClick={exportarPdfProfessor}
                disabled={gerandoPdf}
              >
                {gerandoPdf ? (
                  <>
                    <FontAwesomeIcon icon={faSpinner} spin /> A gerar PDF…
                  </>
                ) : (
                  <>
                    <FontAwesomeIcon icon={faFilePdf} /> Baixar PDF (Apontamento)
                  </>
                )}
              </button>
            </div>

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
                    <span className="badge badge--azul">{item.classe}ª Classe</span>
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
                      <FontAwesomeIcon icon={faLightbulb} /> Sugestão metodológica
                    </h4>
                    <Markdown texto={item.sugestoes} />
                  </div>
                )}
              </article>
            ))}

            {/* BLOCO INTERACTIVO: TESTAR CONHECIMENTOS (LIMITE EXACTO, SEM "ALEATÓRIO") */}
            {totalPerguntasDisp > 0 && (
              <section className="card-testar">
                <div className="card-testar__cabeca">
                  <span className="card-testar__icone">
                    <FontAwesomeIcon icon={faBolt} />
                  </span>
                  <div>
                    <h3>Testar os meus conhecimentos</h3>
                    <p>
                      Existem <strong>{totalPerguntasDisp} questões oficiais</strong> do programa disponíveis para os{' '}
                      <strong>{conteudos.length}</strong>{' '}
                      {conteudos.length === 1 ? 'subtema carregado' : 'subtemas carregados'}. Escolha até{' '}
                      <strong>{maxPermitido}</strong> questões:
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
                      {n} questões
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`pill-qtd${qtdPerguntas === maxPermitido ? ' activo' : ''}`}
                    onClick={() => setQtdPerguntas(maxPermitido)}
                  >
                    Máximo ({maxPermitido})
                  </button>
                  <label className="qtd-manual">
                    <span>Quantidade (1–{maxPermitido}):</span>
                    <input
                      type="number"
                      min={1}
                      max={maxPermitido}
                      value={qtdPerguntas}
                      onChange={(e) => {
                        const bruto = Number(e.target.value);
                        if (!Number.isFinite(bruto)) return;
                        setQtdPerguntas(Math.max(1, Math.min(maxPermitido, Math.trunc(bruto))));
                      }}
                    />
                  </label>
                </div>

                <button type="button" className="btn btn--primario btn--bloco" onClick={gerarExercicios}>
                  <FontAwesomeIcon icon={faBolt} /> Iniciar exercício ({qtdPerguntas}{' '}
                  {qtdPerguntas === 1 ? 'questão oficial' : 'questões oficiais'})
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
