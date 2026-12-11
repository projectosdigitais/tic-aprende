'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheck,
  faXmark,
  faLightbulb,
  faArrowRight,
  faRotateRight,
  faTriangleExclamation,
  faTrophy,
  faSpinner,
  faChartLine,
  faCircleCheck,
} from '@fortawesome/free-solid-svg-icons';
import { apiAuth, apiConteudos, ErroApi } from '@/lib/api';
import { calcularNota20, classificarNota20, formatarNota20 } from '@/lib/util';
import type { PerguntaGerada, ResultadoCorreccao } from '@/lib/tipos';

interface Props {
  perguntas: PerguntaGerada[];
  aoReiniciar: () => void;
  aoFechar?: () => void;
}

export default function QuizInteractivo({ perguntas, aoReiniciar, aoFechar }: Props) {
  const [indice, setIndice] = useState(0);
  const [escolha, setEscolha] = useState<string | null>(null);
  const [aVerificar, setAVerificar] = useState(false);
  const [erroReq, setErroReq] = useState<string | null>(null);
  const [resultados, setResultados] = useState<Record<string, ResultadoCorreccao>>({});
  const [explicacaoAberta, setExplicacaoAberta] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [progressoGuardado, setProgressoGuardado] = useState<'pendente' | 'ok' | 'erro'>('pendente');
  const salvouRef = useRef(false);

  const actual = perguntas[indice];
  const resActual = actual ? resultados[actual.chave] : undefined;
  const total = perguntas.length;
  const respondidas = Object.values(resultados);
  const totalAcertos = respondidas.filter((r) => r.acertou).length;
  const totalErros = respondidas.filter((r) => !r.acertou).length;

  // Guarda automaticamente a pontuação (0–20 e %) no Firestore ao concluir o exercício
  useEffect(() => {
    if (!concluido || salvouRef.current || perguntas.length === 0) return;
    salvouRef.current = true;

    const primeira = perguntas[0];
    const temasUnicos = Array.from(new Set(perguntas.map((p) => p.tema)));
    const subtemasUnicos = Array.from(new Set(perguntas.map((p) => p.subtema)));

    apiAuth('/progresso', {
      metodo: 'POST',
      corpo: {
        classe: primeira.classe,
        trimestre: primeira.trimestre || '',
        tema: temasUnicos.length === 1 ? temasUnicos[0] : `${temasUnicos[0]} (+${temasUnicos.length - 1})`,
        subtema: subtemasUnicos.length === 1 ? subtemasUnicos[0] : `${subtemasUnicos.length} subtemas do programa`,
        acertos: totalAcertos,
        total,
      },
    })
      .then(() => setProgressoGuardado('ok'))
      .catch(() => setProgressoGuardado('erro'));
  }, [concluido, perguntas, totalAcertos, total]);

  async function verificarAgora() {
    if (!actual || !escolha || aVerificar) return;
    setAVerificar(true);
    setErroReq(null);
    try {
      const res = await apiConteudos<ResultadoCorreccao>('/exercicios/corrigir', {
        metodo: 'POST',
        corpo: {
          classe: actual.classe,
          linhaId: actual.linhaId,
          numero: actual.numero,
          respostaEscolhida: escolha,
        },
      });
      setResultados((prev) => ({ ...prev, [actual.chave]: res }));

      // Se o utilizador errou, guarda automaticamente em "Meus Erros" (Worker Auth → Firestore)
      if (!res.acertou) {
        apiAuth('/meus-erros', {
          metodo: 'POST',
          corpo: {
            chave: res.chave,
            classe: res.classe,
            trimestre: res.trimestre,
            tema: res.tema,
            subtema: res.subtema,
            enunciado: res.enunciado,
            respostaUtilizador: res.textoRespostaEscolhida,
            respostaCorrecta: res.textoRespostaCorrecta,
            explicacao: res.explicacao,
          },
        }).catch(() => undefined);
      }
    } catch (e) {
      setErroReq(e instanceof ErroApi ? e.message : 'Não foi possível verificar a resposta. Tente novamente.');
    } finally {
      setAVerificar(false);
    }
  }

  function avancar() {
    if (indice + 1 < total) {
      setIndice((i) => i + 1);
      setEscolha(null);
      setExplicacaoAberta(false);
      setErroReq(null);
    } else {
      setConcluido(true);
    }
  }

  if (concluido) {
    const pct = total > 0 ? Math.round((totalAcertos / total) * 100) : 0;
    const nota20 = calcularNota20(totalAcertos, total);
    const classificacao = classificarNota20(nota20);

    return (
      <section className="quiz-resumo">
        <div className="quiz-resumo__hero">
          <div className="anel-nota" style={{ ['--pct' as string]: `${pct}%` }}>
            <div className="anel-nota__centro">
              <strong>{formatarNota20(nota20)}</strong>
              <small>/ 20 val.</small>
            </div>
          </div>

          <div className="quiz-resumo__meta">
            <div className="quiz-resumo__badges">
              <span className="badge badge--azul">
                <FontAwesomeIcon icon={faTrophy} /> {classificacao.rotulo}
              </span>
              <span className="badge badge--neutro">{pct}% de acerto</span>
            </div>
            <h2>
              {nota20 >= 16
                ? 'Excelente desempenho!'
                : nota20 >= 10
                  ? 'Bom progresso, continua a praticar!'
                  : 'Continua a rever os conteúdos para subir a nota!'}
            </h2>
            <p>
              Obtiveste <strong>{formatarNota20(nota20)} / 20 valores</strong> (<strong>{pct}%</strong>) —{' '}
              <strong>{totalAcertos}</strong> certas em <strong>{total}</strong> questões oficiais.
              {totalErros > 0 && ' As questões que erraste foram guardadas em Meus Erros para revisão.'}
            </p>
            {progressoGuardado === 'ok' && (
              <span className="nota-guardada">
                <FontAwesomeIcon icon={faCircleCheck} /> Pontuação guardada no teu Progresso
              </span>
            )}
          </div>
        </div>

        <div className="quiz-resumo__accoes">
          <button type="button" className="btn btn--primario btn--sm" onClick={aoReiniciar}>
            <FontAwesomeIcon icon={faRotateRight} /> Novo exercício
          </button>
          <Link href="/progresso/" className="btn btn--contorno btn--sm">
            <FontAwesomeIcon icon={faChartLine} /> Ver Progresso
          </Link>
          {totalErros > 0 && (
            <Link href="/meus-erros/" className="btn btn--alerta btn--sm">
              <FontAwesomeIcon icon={faTriangleExclamation} /> Meus Erros ({totalErros})
            </Link>
          )}
          {aoFechar && (
            <button type="button" className="btn btn--fantasma btn--sm" onClick={aoFechar}>
              Voltar aos conteúdos
            </button>
          )}
        </div>
      </section>
    );
  }

  if (!actual) return null;

  return (
    <section className="quiz-box">
      <div className="quiz-topo">
        <div className="quiz-topo__info">
          <span className="badge badge--neutro">
            Questão {indice + 1} de {total}
          </span>
          <span className="badge badge--suave">
            {actual.tipo === 'vf' ? 'Verdadeiro ou Falso' : 'Múltipla escolha'}
          </span>
        </div>
        <span className="quiz-placar">
          <strong className="cor-ok">{totalAcertos}</strong> certas · <strong className="cor-erro">{totalErros}</strong> erradas
        </span>
      </div>

      <div className="barra-progresso" aria-hidden>
        <span style={{ width: `${((indice + (resActual ? 1 : 0)) / total) * 100}%` }} />
      </div>

      <p className="quiz-contexto">
        <strong>{actual.tema}</strong> · {actual.subtema}
      </p>

      <h3 className="quiz-enunciado">{actual.enunciado}</h3>

      <div className="opcoes" role="radiogroup" aria-label="Opções de resposta">
        {actual.opcoes.map((o) => {
          const seleccionada = escolha === o.codigo;
          const bloqueada = Boolean(resActual);
          const ehCerta = resActual && resActual.respostaCorrecta.toLowerCase() === o.codigo.toLowerCase();
          const ehErradaEscolhida = resActual && !resActual.acertou && seleccionada;

          return (
            <button
              key={o.codigo}
              type="button"
              role="radio"
              aria-checked={seleccionada}
              disabled={bloqueada || aVerificar}
              onClick={() => setEscolha(o.codigo)}
              className={`opcao${seleccionada ? ' opcao--sel' : ''}${ehCerta ? ' opcao--certa' : ''}${ehErradaEscolhida ? ' opcao--errada' : ''}`}
            >
              <span className="opcao__letra">
                {ehCerta ? (
                  <FontAwesomeIcon icon={faCheck} />
                ) : ehErradaEscolhida ? (
                  <FontAwesomeIcon icon={faXmark} />
                ) : actual.tipo === 'vf' ? (
                  o.codigo.charAt(0)
                ) : (
                  o.codigo
                )}
              </span>
              <span className="opcao__texto">{o.texto}</span>
            </button>
          );
        })}
      </div>

      {erroReq && <p className="alerta-inline" role="alert">{erroReq}</p>}

      {resActual && (
        <div className={`feedback-tempo-real ${resActual.acertou ? 'feedback--ok' : 'feedback--erro'}`}>
          <div className="feedback-tempo-real__topo">
            <strong>
              <FontAwesomeIcon icon={resActual.acertou ? faCheck : faXmark} />{' '}
              {resActual.acertou ? 'Resposta correcta!' : `Resposta incorrecta · Certa: ${resActual.textoRespostaCorrecta}`}
            </strong>
            {resActual.explicacao && (
              <button
                type="button"
                className="btn btn--sm btn--papel"
                onClick={() => setExplicacaoAberta((v) => !v)}
              >
                <FontAwesomeIcon icon={faLightbulb} /> {explicacaoAberta ? 'Ocultar explicação' : 'Ver explicação'}
              </button>
            )}
          </div>
          {explicacaoAberta && resActual.explicacao && (
            <p className="feedback-tempo-real__exp">{resActual.explicacao}</p>
          )}
          {!resActual.acertou && (
            <small className="feedback-tempo-real__nota">Guardada automaticamente em Meus Erros para revisão.</small>
          )}
        </div>
      )}

      <div className="quiz-accoes">
        {!resActual ? (
          <button
            type="button"
            className="btn btn--primario btn--bloco"
            disabled={!escolha || aVerificar}
            onClick={verificarAgora}
          >
            {aVerificar ? (
              <>
                <FontAwesomeIcon icon={faSpinner} spin /> A corrigir…
              </>
            ) : (
              <>
                <FontAwesomeIcon icon={faCheck} /> Verificar resposta
              </>
            )}
          </button>
        ) : (
          <button type="button" className="btn btn--primario btn--bloco" onClick={avancar}>
            {indice + 1 < total ? (
              <>
                Próxima questão <FontAwesomeIcon icon={faArrowRight} />
              </>
            ) : (
              <>
                Ver nota final (0–20) <FontAwesomeIcon icon={faTrophy} />
              </>
            )}
          </button>
        )}
      </div>
    </section>
  );
}
