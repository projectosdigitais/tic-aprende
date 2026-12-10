'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import RotaProtegida from '@/components/RotaProtegida';
import Estrutura from '@/components/Estrutura';
import { Aviso, Carregador, Vazio } from '@/components/Estados';
import { IconeCerto } from '@/components/Icones';
import { api, ErroApi } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import type { Correccao, ExercicioResumo, Pergunta } from '@/lib/tipos';

type Resposta = { exercicio: Omit<ExercicioResumo, 'total_perguntas'>; perguntas: Pergunta[] };
const LETRAS = 'ABCDEFGH';

function marcadorOpcao(p: Pergunta, texto: string, indice: number): string {
  if (p.tipo === 'vf' || p.opcoes.length === 2) {
    const t = texto.trim().toLowerCase();
    if (t.startsWith('v')) return 'V';
    if (t.startsWith('f')) return 'F';
  }
  return LETRAS[indice] ?? String(indice + 1);
}

function Resolver() {
  const idTexto = useSearchParams().get('id') ?? '';
  const id = /^\d{1,9}$/.test(idTexto) ? Number(idTexto) : null;
  const { dados, erro, carregando, repetir } = useApi<Resposta>(id ? `/exercicios/${id}` : null);

  const [indice, setIndice] = useState(0);
  const [respostas, setRespostas] = useState<Record<string, number>>({});
  const [resultado, setResultado] = useState<Correccao | null>(null);
  const [explicacoesAbertas, setExplicacoesAbertas] = useState<Record<number, boolean>>({});
  const [aEnviar, setAEnviar] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);

  if (!id) {
    return (
      <Estrutura titulo="Exercício" voltarPara="/exercicios/">
        <Aviso mensagem="Exercício inválido." />
      </Estrutura>
    );
  }

  const perguntas = dados?.perguntas ?? [];
  const total = perguntas.length;
  const actual = perguntas[indice];
  const respondidas = Object.keys(respostas).length;

  async function submeter() {
    setAEnviar(true);
    setErroEnvio(null);
    try {
      const r = await api<Correccao>(`/exercicios/${id}/verificar`, { metodo: 'POST', corpo: { respostas } });
      setResultado(r);
      setExplicacoesAbertas({});
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setErroEnvio(e instanceof ErroApi ? e.message : 'Não foi possível corrigir.');
    } finally {
      setAEnviar(false);
    }
  }

  function recomecar() {
    setRespostas({});
    setResultado(null);
    setExplicacoesAbertas({});
    setIndice(0);
  }

  const alternarExplicacao = (pid: number) =>
    setExplicacoesAbertas((prev) => ({ ...prev, [pid]: !prev[pid] }));

  const voltar = dados ? `/exercicios/?classe=${dados.exercicio.classe}` : '/exercicios/';

  return (
    <Estrutura titulo={dados?.exercicio.titulo ?? 'Exercício'} subtitulo={dados ? `${dados.exercicio.classe}ª Classe` : undefined} voltarPara={voltar}>
      {carregando && <Carregador />}
      {erro && <Aviso mensagem={erro} aoRepetir={repetir} />}
      {dados && total === 0 && <Vazio titulo="Este exercício ainda não tem perguntas." />}

      {/* ---------- Resultado ---------- */}
      {resultado && (
        <>
          <section className="resultado">
            <p>A tua pontuação</p>
            <p className="resultado__nota">{resultado.percentagem}%</p>
            <p>
              {resultado.acertos} de {resultado.total} respostas certas
            </p>
          </section>

          {perguntas.map((p, i) => {
            const c = resultado.correccao.find((x) => x.perguntaId === p.id);
            const aberta = Boolean(explicacoesAbertas[p.id]);
            return (
              <article key={p.id} className="revisao">
                <span className="pergunta__numero">
                  Pergunta {i + 1} · {c?.acertou ? 'Certa' : 'Errada'}
                </span>
                <h3>{p.enunciado}</h3>
                <div className="opcoes">
                  {p.opcoes.map((o, j) => {
                    const certa = o.id === c?.correcta;
                    const errada = !certa && o.id === c?.escolhida;
                    return (
                      <div key={o.id} className={`opcao${certa ? ' opcao--certa' : ''}${errada ? ' opcao--errada' : ''}`}>
                        <span className="opcao__letra">
                          {certa ? <IconeCerto width={18} height={18} /> : marcadorOpcao(p, o.texto, j)}
                        </span>
                        {o.texto}
                      </div>
                    );
                  })}
                </div>
                {c?.explicacao && (
                  <div className="explicacao-bloco">
                    <button
                      type="button"
                      className={`botao botao--pequeno ${c.acertou ? 'botao--contorno' : 'botao--mostarda'}`}
                      onClick={() => alternarExplicacao(p.id)}
                      aria-expanded={aberta}
                    >
                      {aberta ? 'Ocultar explicação' : c.acertou ? 'Ver explicação' : 'Pedir explicação do erro'}
                    </button>
                    {aberta && <p className="explicacao-caixa">{c.explicacao}</p>}
                  </div>
                )}
              </article>
            );
          })}

          <div className="linha-botoes mt">
            <button type="button" className="botao botao--contorno" onClick={recomecar}>
              Tentar de novo
            </button>
            <Link href={voltar} className="botao">
              Outros exercícios
            </Link>
          </div>
        </>
      )}

      {/* ---------- Perguntas ---------- */}
      {!resultado && actual && (
        <>
          <div className="progresso" aria-hidden>
            <span style={{ width: `${((indice + 1) / total) * 100}%` }} />
          </div>
          <span className="pergunta__numero">
            Pergunta {indice + 1} de {total} · {actual.tipo === 'vf' ? 'Verdadeiro ou Falso' : 'Múltipla escolha'}
          </span>
          <h2 className="pergunta__enunciado">{actual.enunciado}</h2>

          <div className="opcoes" role="radiogroup" aria-label="Opções">
            {actual.opcoes.map((o, j) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={respostas[String(actual.id)] === o.id}
                className="opcao"
                onClick={() => setRespostas((r) => ({ ...r, [String(actual.id)]: o.id }))}
              >
                <span className="opcao__letra">{marcadorOpcao(actual, o.texto, j)}</span>
                {o.texto}
              </button>
            ))}
          </div>

          {erroEnvio && <p className="alerta" role="alert">{erroEnvio}</p>}

          <div className="linha-botoes">
            <button type="button" className="botao botao--contorno" disabled={indice === 0} onClick={() => setIndice((i) => i - 1)}>
              Anterior
            </button>
            {indice < total - 1 ? (
              <button type="button" className="botao" disabled={respostas[String(actual.id)] === undefined} onClick={() => setIndice((i) => i + 1)}>
                Seguinte
              </button>
            ) : (
              <button type="button" className="botao botao--mostarda" disabled={aEnviar || respondidas < total} onClick={submeter}>
                {aEnviar ? 'A corrigir…' : 'Corrigir'}
              </button>
            )}
          </div>
        </>
      )}
    </Estrutura>
  );
}

export default function PaginaResolver() {
  return (
    <RotaProtegida>
      <Suspense fallback={<Carregador />}>
        <Resolver />
      </Suspense>
    </RotaProtegida>
  );
}
