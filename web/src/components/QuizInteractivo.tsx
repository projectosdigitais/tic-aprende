'use client';

import { useState } from 'react';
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
} from '@fortawesome/free-solid-svg-icons';
import { apiAuth, apiConteudos, ErroApi } from '@/lib/api';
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

  const actual = perguntas[indice];
  const resActual = actual ? resultados[actual.chave] : undefined;
  const total = perguntas.length;
  const respondidas = Object.values(resultados);
  const totalAcertos = respondidas.filter((r) => r.acertou).length;
  const totalErros = respondidas.filter((r) => !r.acertou).length;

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

      // Se o aluno errou, guarda automaticamente em "Meus Erros" (Worker Auth → Firestore)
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
      setErroReq(e instanceof ErroApi ? e.message : 'Não foi possível verificar a resposta.');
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
    return (
      <section className="quiz-resumo">
        <div className="quiz-resumo__hero">
          <div className="anel-nota" style={{ ['--pct' as string]: `${pct}%` }}>
            <span>{pct}%</span>
          </div>
          <div className="quiz-resumo__meta">
            <span className="badge badge--verde">
              <FontAwesomeIcon icon={faTrophy} /> Exercício concluído
            </span>
            <h2>
              {pct >= 80 ? 'Excelente desempenho!' : pct >= 50 ? 'Bom trabalho, continua a praticar!' : 'Continua a rever os pontos em falta!'}
            </h2>
            <p>
              Acertaste <strong>{totalAcertos}</strong> de <strong>{total}</strong> perguntas.
              {totalErros > 0 && ' As perguntas que erraste foram guardadas automaticamente em Meus Erros para reveres quando quiseres.'}
            </p>
          </div>
        </div>

        <div className="quiz-resumo__accoes">
          <button type="button" className="btn btn--primario" onClick={aoReiniciar}>
            <FontAwesomeIcon icon={faRotateRight} /> Gerar novo teste aleatório
          </button>
          {totalErros > 0 && (
            <Link href="/meus-erros/" className="btn btn--alerta">
              <FontAwesomeIcon icon={faTriangleExclamation} /> Ver os meus erros ({totalErros})
            </Link>
          )}
          {aoFechar && (
            <button type="button" className="btn btn--contorno" onClick={aoFechar}>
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
            Pergunta {indice + 1} de {total}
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
                Próxima pergunta <FontAwesomeIcon icon={faArrowRight} />
              </>
            ) : (
              <>
                Ver resultado final <FontAwesomeIcon icon={faTrophy} />
              </>
            )}
          </button>
        )}
      </div>
    </section>
  );
}
