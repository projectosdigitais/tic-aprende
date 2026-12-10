'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBolt, faCheckSquare, faSquare, faSliders } from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import ScannerExercicios from '@/components/ScannerExercicios';
import QuizInteractivo from '@/components/QuizInteractivo';
import { Aviso, SkeletonLista, Vazio } from '@/components/Estados';
import { useAuth } from '@/context/AuthContext';
import { apiConteudos, ErroApi } from '@/lib/api';
import { CLASSES } from '@/lib/util';
import type { PerguntaGerada, TemaFiltro, UnidadeFiltro } from '@/lib/tipos';

function GeradorExercicios() {
  const { perfil } = useAuth();
  const qClasse = Number(useSearchParams().get('classe'));
  const [classe, setClasse] = useState<number>(
    CLASSES.includes(qClasse as (typeof CLASSES)[number]) ? qClasse : (perfil?.classe ?? 7)
  );
  const [unidades, setUnidades] = useState<UnidadeFiltro[]>([]);
  const [unidadesSel, setUnidadesSel] = useState<number[]>([]);
  const [temas, setTemas] = useState<TemaFiltro[]>([]);
  const [temasSel, setTemasSel] = useState<string[]>([]);
  const [quantidade, setQuantidade] = useState<number>(5);

  const [carregando, setCarregando] = useState(true);
  const [aEscanear, setAEscanear] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<PerguntaGerada[] | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    setCarregando(true);
    setErro(null);
    setUnidadesSel([]);
    setTemas([]);
    setTemasSel([]);
    setQuiz(null);
    apiConteudos<{ unidades: UnidadeFiltro[] }>(`/filtros/unidades?classe=${classe}`, { sinal: ctrl.signal })
      .then((r) => setUnidades(r.unidades))
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar unidades.');
      })
      .finally(() => !ctrl.signal.aborted && setCarregando(false));
    return () => ctrl.abort();
  }, [classe]);

  useEffect(() => {
    if (unidadesSel.length === 0) {
      setTemas([]);
      setTemasSel([]);
      return;
    }
    const ctrl = new AbortController();
    setTemasSel([]);
    apiConteudos<{ temas: TemaFiltro[] }>(`/filtros/temas?classe=${classe}&unidades=${unidadesSel.join(',')}`, {
      sinal: ctrl.signal,
    })
      .then((r) => setTemas(r.temas))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [classe, unidadesSel]);

  const toggleU = (n: number) => setUnidadesSel((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  const toggleT = (t: string) => setTemasSel((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));

  async function gerar() {
    setAEscanear(true);
    setErro(null);
    const t0 = Date.now();
    try {
      const r = await apiConteudos<{ perguntas: PerguntaGerada[] }>('/exercicios/gerar', {
        metodo: 'POST',
        corpo: {
          classe,
          unidades: unidadesSel.length ? unidadesSel : undefined,
          temas: temasSel.length ? temasSel : undefined,
          quantidade,
        },
      });
      const falta = Math.max(0, 1500 - (Date.now() - t0));
      if (falta > 0) await new Promise((ok) => setTimeout(ok, falta));
      setQuiz(r.perguntas);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível gerar os exercícios.');
    } finally {
      setAEscanear(false);
    }
  }

  return (
    <AppShell titulo="Iniciar Exercícios" subtitulo="Sorteio aleatório com correcção em tempo real" voltarPara="/dashboard/">
      {aEscanear && <ScannerExercicios quantidade={quantidade} />}

      {quiz ? (
        <QuizInteractivo perguntas={quiz} aoReiniciar={gerar} aoFechar={() => setQuiz(null)} />
      ) : (
        <section className="painel-filtros">
          <div className="filtro-passo">
            <div className="filtro-passo__cabeca">
              <span className="filtro-num">1</span>
              <div>
                <h2>Escolha a Classe</h2>
                <p>Perguntas seleccionadas aleatoriamente do banco D1</p>
              </div>
            </div>
            <div className="pills-classes">
              {CLASSES.map((c) => (
                <button key={c} type="button" className={`pill-classe${classe === c ? ' activo' : ''}`} onClick={() => setClasse(c)}>
                  {c}ª Classe
                </button>
              ))}
            </div>
          </div>

          <div className="filtro-passo">
            <div className="filtro-passo__cabeca">
              <span className="filtro-num">2</span>
              <div>
                <h2>Filtrar por Unidade Temática (opcional)</h2>
                <p>Deixe sem selecção para sortear de toda a {classe}ª Classe</p>
              </div>
            </div>

            {carregando ? (
              <SkeletonLista quantidade={2} />
            ) : unidades.length === 0 ? (
              <Vazio titulo="Sem conteúdos nesta classe" texto="Ainda não existem perguntas publicadas para esta classe." />
            ) : (
              <div className="grelha-unidades">
                {unidades.map((u) => {
                  const sel = unidadesSel.includes(u.numero);
                  return (
                    <button key={u.numero} type="button" className={`card-filtro${sel ? ' activo' : ''}`} onClick={() => toggleU(u.numero)}>
                      <div className="card-filtro__topo">
                        <span className="badge badge--suave">{u.trimestre}</span>
                        <FontAwesomeIcon icon={sel ? faCheckSquare : faSquare} className="card-filtro__check" />
                      </div>
                      <strong>Unidade {u.numero}: {u.titulo}</strong>
                      <small>{u.total_subtemas} subtemas</small>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {temas.length > 0 && (
            <div className="filtro-passo animar-entrada">
              <div className="filtro-passo__cabeca">
                <span className="filtro-num">3</span>
                <div>
                  <h2>Filtrar por Tema (opcional)</h2>
                  <p>Marque temas específicos se quiser focar o treino</p>
                </div>
              </div>
              <div className="grelha-temas">
                {temas.map((t) => {
                  const sel = temasSel.includes(t.tema);
                  return (
                    <button key={t.tema} type="button" className={`chip-tema${sel ? ' activo' : ''}`} onClick={() => toggleT(t.tema)}>
                      <FontAwesomeIcon icon={sel ? faCheckSquare : faSquare} />
                      <span><strong>{t.tema}</strong></span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="filtro-passo">
            <div className="filtro-passo__cabeca">
              <span className="filtro-num">
                <FontAwesomeIcon icon={faSliders} />
              </span>
              <div>
                <h2>Quantas perguntas quer responder?</h2>
                <p>Correcção em tempo real + explicação disponível a cada pergunta</p>
              </div>
            </div>
            <div className="seletor-qtd">
              {[5, 10, 15, 20].map((n) => (
                <button key={n} type="button" className={`pill-qtd${quantidade === n ? ' activo' : ''}`} onClick={() => setQuantidade(n)}>
                  {n} perguntas
                </button>
              ))}
              <label className="qtd-manual">
                <span>Outro:</span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={quantidade}
                  onChange={(e) => setQuantidade(Math.max(1, Math.min(50, Number(e.target.value) || 5)))}
                />
              </label>
            </div>
          </div>

          {erro && <Aviso mensagem={erro} />}

          <button type="button" className="btn btn--primario btn--lg btn--bloco" disabled={unidades.length === 0} onClick={gerar}>
            <FontAwesomeIcon icon={faBolt} /> Gerar {quantidade} exercícios aleatórios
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
