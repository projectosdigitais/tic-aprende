'use client';

import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTrophy,
  faChartLine,
  faCheckDouble,
  faBullseye,
  faTriangleExclamation,
  faPenToSquare,
  faClock,
} from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import { Aviso, SkeletonLista, Vazio } from '@/components/Estados';
import { useApi } from '@/lib/useApi';
import { classificarNota20, formatarDataCurta, formatarNota20 } from '@/lib/util';
import type { ErroGuardado, RespostaProgresso } from '@/lib/tipos';

function MeuProgresso() {
  const { dados, erro, carregando, repetir } = useApi<RespostaProgresso>('/progresso', 'auth');
  const { dados: dadosErros } = useApi<{ erros: ErroGuardado[] }>('/meus-erros', 'auth');

  const resumo = dados?.resumo;
  const porClasse = dados?.porClasse ?? [];
  const historico = dados?.historico ?? [];
  const totalErros = dadosErros?.erros.length ?? 0;

  return (
    <AppShell
      titulo="Meu Progresso"
      subtitulo="Evolução detalhada em valores (0–20) e percentagem"
      voltarPara="/dashboard/"
    >
      {carregando && <SkeletonLista quantidade={4} />}
      {erro && <Aviso mensagem={erro} aoRepetir={repetir} />}

      {!carregando && !erro && resumo && resumo.totalSessoes === 0 && (
        <Vazio
          titulo="Ainda não tens pontuações registadas"
          texto="Conclui o teu primeiro exercício curricular para veres aqui a tua nota de 0 a 20 valores, a percentagem e a evolução por classe."
          accao={
            <Link href="/exercicios/" className="btn btn--primario btn--sm">
              <FontAwesomeIcon icon={faPenToSquare} /> Iniciar primeiro exercício
            </Link>
          }
        />
      )}

      {!carregando && !erro && resumo && resumo.totalSessoes > 0 && (
        <div className="progresso-wrap animar-entrada">
          {/* Resumo principal 0–20 + % */}
          <section className="progresso-hero">
            <div
              className="anel-nota anel-nota--sm"
              style={{ ['--pct' as string]: `${resumo.mediaPercentagem}%` }}
            >
              <div className="anel-nota__centro">
                <strong>{formatarNota20(resumo.mediaNota20)}</strong>
                <small>/ 20 val.</small>
              </div>
            </div>

            <div className="progresso-hero__info">
              <div className="quiz-resumo__badges">
                <span className="badge badge--azul">
                  <FontAwesomeIcon icon={faTrophy} /> {classificarNota20(resumo.mediaNota20).rotulo}
                </span>
                <span className="badge badge--neutro">{resumo.mediaPercentagem}% média global</span>
              </div>
              <h2>Desempenho Geral em TIC</h2>
              <p>
                Acertaste <strong>{resumo.totalAcertos}</strong> de <strong>{resumo.totalPerguntas}</strong> questões
                em <strong>{resumo.totalSessoes}</strong>{' '}
                {resumo.totalSessoes === 1 ? 'sessão avaliada' : 'sessões avaliadas'}.
              </p>
            </div>
          </section>

          {/* Grelha de indicadores compactos */}
          <section className="progresso-stats">
            <div className="stat-card">
              <span className="stat-card__icone">
                <FontAwesomeIcon icon={faChartLine} />
              </span>
              <strong>{formatarNota20(resumo.mediaNota20)} / 20</strong>
              <small>Média ({resumo.mediaPercentagem}%)</small>
            </div>
            <div className="stat-card">
              <span className="stat-card__icone stat-card__icone--ouro">
                <FontAwesomeIcon icon={faTrophy} />
              </span>
              <strong>{formatarNota20(resumo.melhorNota20)} / 20</strong>
              <small>Melhor nota</small>
            </div>
            <div className="stat-card">
              <span className="stat-card__icone stat-card__icone--ok">
                <FontAwesomeIcon icon={faCheckDouble} />
              </span>
              <strong>{resumo.totalSessoes}</strong>
              <small>{resumo.totalSessoes === 1 ? 'Exercício feito' : 'Exercícios feitos'}</small>
            </div>
            <Link href="/meus-erros/" className="stat-card stat-card--link">
              <span className="stat-card__icone stat-card__icone--alerta">
                <FontAwesomeIcon icon={faTriangleExclamation} />
              </span>
              <strong>{totalErros}</strong>
              <small>Erros por rever</small>
            </Link>
          </section>

          {/* Evolução por Classe */}
          {porClasse.length > 0 && (
            <section className="prog-bloco">
              <div className="prog-bloco__topo">
                <h3>
                  <FontAwesomeIcon icon={faBullseye} /> Desempenho por Classe
                </h3>
              </div>
              <div className="prog-classes">
                {porClasse.map((c) => (
                  <div key={c.classe} className="prog-classe-item">
                    <div className="prog-classe-item__cabeca">
                      <strong>{c.classe}ª Classe</strong>
                      <span>
                        <strong>{formatarNota20(c.nota20)} / 20</strong> · {c.percentagem}% ({c.sessoes}{' '}
                        {c.sessoes === 1 ? 'sessão' : 'sessões'})
                      </span>
                    </div>
                    <div className="barra-progresso">
                      <span style={{ width: `${c.percentagem}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Histórico detalhado */}
          <section className="prog-bloco">
            <div className="prog-bloco__topo">
              <h3>
                <FontAwesomeIcon icon={faClock} /> Histórico de avaliações
              </h3>
              <Link href="/exercicios/" className="btn btn--primario btn--sm">
                <FontAwesomeIcon icon={faPenToSquare} /> Praticar
              </Link>
            </div>

            <ul className="prog-historico">
              {historico.map((h) => {
                const cls = classificarNota20(h.nota20);
                return (
                  <li key={h.id} className="prog-item">
                    <div className="prog-item__info">
                      <div className="prog-item__badges">
                        <span className="badge badge--azul">{h.classe}ª Classe</span>
                        {h.trimestre && <span className="badge badge--neutro">{h.trimestre}</span>}
                        <small className="prog-item__data">{formatarDataCurta(h.criadoEm)}</small>
                      </div>
                      <strong>{h.tema}</strong>
                      {h.subtema && <small>{h.subtema}</small>}
                    </div>
                    <div className={`prog-item__nota prog-nota--${cls.tom}`}>
                      <strong>{formatarNota20(h.nota20)} / 20</strong>
                      <small>
                        {h.percentagem}% ({h.acertos}/{h.total})
                      </small>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </AppShell>
  );
}

export default function PaginaProgresso() {
  return (
    <RotaProtegida>
      <MeuProgresso />
    </RotaProtegida>
  );
}
