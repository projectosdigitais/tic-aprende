'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRight,
  faBookOpen,
  faSliders,
  faBolt,
  faTriangleExclamation,
  faGraduationCap,
  faChalkboardUser,
  faShieldHalved,
  faHeadset,
} from '@fortawesome/free-solid-svg-icons';
import Logo from '@/components/Logo';
import ModalInfo from '@/components/ModalInfo';
import ModalContactos from '@/components/ModalContactos';
import { useAuth } from '@/context/AuthContext';
import { SITE, type SlugInfo } from '@/data/site';
import { CLASSES } from '@/lib/util';

export default function PaginaInicial() {
  const { utilizador, perfil } = useAuth();
  const [info, setInfo] = useState<SlugInfo | null>(null);
  const [contactos, setContactos] = useState(false);
  const autenticado = Boolean(utilizador && perfil);

  return (
    <div className="landing">
      <header className="landing__topo">
        <div className="container landing__topo-inner">
          <Logo />
          <div className="landing__topo-accoes">
            <button type="button" className="btn btn--fantasma btn--sm" onClick={() => setContactos(true)}>
              <FontAwesomeIcon icon={faHeadset} /> Contactos
            </button>
            {autenticado ? (
              <Link href="/dashboard/" className="btn btn--primario btn--sm">
                Ir para o Painel <FontAwesomeIcon icon={faArrowRight} />
              </Link>
            ) : (
              <>
                <Link href="/entrar/" className="btn btn--contorno btn--sm">
                  Entrar
                </Link>
                <Link href="/criar-conta/" className="btn btn--primario btn--sm">
                  Criar conta
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__conteudo">
            <span className="badge badge--verde">
              <FontAwesomeIcon icon={faGraduationCap} /> {SITE.subtitulo} · 7ª à 12ª Classe
            </span>
            <h1>Domina as TIC com método, prática e clareza.</h1>
            <p className="hero__texto">
              Conteúdos completos organizados por <strong>classe, trimestre, unidade temática, tema e subtema</strong> —
              com resumos instantâneos, gerador aleatório de exercícios, correcção em tempo real e caderno de erros.
            </p>
            <div className="hero__botoes">
              {autenticado ? (
                <Link href="/dashboard/" className="btn btn--primario btn--lg">
                  Abrir o meu Painel <FontAwesomeIcon icon={faArrowRight} />
                </Link>
              ) : (
                <>
                  <Link href="/criar-conta/" className="btn btn--primario btn--lg">
                    Criar conta grátis <FontAwesomeIcon icon={faArrowRight} />
                  </Link>
                  <Link href="/entrar/" className="btn btn--contorno btn--lg">
                    Já tenho conta
                  </Link>
                </>
              )}
            </div>
            <div className="hero__metricas">
              <div>
                <strong>6 Classes</strong>
                <span>1º e 2º Ciclo</span>
              </div>
              <div>
                <strong>183 Subtemas</strong>
                <span>Programa oficial</span>
              </div>
              <div>
                <strong>549+ Questões</strong>
                <span>Correcção na hora</span>
              </div>
            </div>
          </div>

          <div className="hero__painel" aria-hidden>
            <div className="preview-card">
              <div className="preview-card__topo">
                <span className="badge badge--neutro">10ª Classe · 3º Trimestre</span>
                <span className="badge badge--verde">Modo Estudo</span>
              </div>
              <h3>Inteligência Artificial e Robótica</h3>
              <ul className="preview-card__passos">
                <li><FontAwesomeIcon icon={faSliders} /> Filtros em cascata por Unidade, Tema e Subtema</li>
                <li><FontAwesomeIcon icon={faBookOpen} /> Alternar entre Conteúdo Completo e Apenas Resumo</li>
                <li><FontAwesomeIcon icon={faBolt} /> Exercícios aleatórios com correcção em tempo real</li>
                <li><FontAwesomeIcon icon={faTriangleExclamation} /> Revisão automática em Meus Erros com explicação</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="sec-recursos">
        <div className="container">
          <div className="sec-cabeca">
            <span className="badge badge--suave">Como te ajuda a aprender</span>
            <h2>Construído para estudantes e professores</h2>
          </div>

          <div className="grelha-recursos">
            <article className="card-recurso">
              <span className="card-recurso__icone">
                <FontAwesomeIcon icon={faSliders} />
              </span>
              <h3>Filtros em cascata</h3>
              <p>Escolhe a classe, selecciona as unidades temáticas, o tema e marca exactamente os subtemas que queres estudar.</p>
            </article>
            <article className="card-recurso">
              <span className="card-recurso__icone">
                <FontAwesomeIcon icon={faBookOpen} />
              </span>
              <h3>Conteúdo + Resumo</h3>
              <p>Lê o texto didáctico detalhado com objectivos e sugestões ou alterna num clique para ver apenas o resumo.</p>
            </article>
            <article className="card-recurso">
              <span className="card-recurso__icone">
                <FontAwesomeIcon icon={faBolt} />
              </span>
              <h3>Testes aleatórios</h3>
              <p>Escolhe quantas perguntas queres responder, recebe correcção em tempo real e pede a explicação sempre que precisares.</p>
            </article>
            <article className="card-recurso">
              <span className="card-recurso__icone">
                <FontAwesomeIcon icon={faShieldHalved} />
              </span>
              <h3>Rápido e seguro</h3>
              <p>Autenticação protegida com Google ou email e senha, com dados isolados em servidores dedicados.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="sec-publicos">
        <div className="container grelha-dois">
          <article className="card-publico">
            <span className="card-publico__icone">
              <FontAwesomeIcon icon={faGraduationCap} />
            </span>
            <h3>Para Estudantes</h3>
            <p>Estuda para testes e exames a partir do telemóvel ou computador, testa o que aprendeste e revê apenas os erros que cometeste.</p>
          </article>
          <article className="card-publico card-publico--prof">
            <span className="card-publico__icone">
              <FontAwesomeIcon icon={faChalkboardUser} />
            </span>
            <h3>Para Professores</h3>
            <p>Consulta objectivos específicos no infinitivo, sugestões metodológicas STEM e banco de questões prontas para dinamizar a sala de aula.</p>
          </article>
        </div>
      </section>

      <section className="sec-classes">
        <div className="container">
          <div className="sec-cabeca">
            <h2>Todas as classes do Ensino Secundário</h2>
            <p>{SITE.lema}</p>
          </div>
          <div className="faixa-classes">
            {CLASSES.map((c) => (
              <Link key={c} href={autenticado ? `/estudar/?classe=${c}` : '/criar-conta/'} className="chip-classe">
                <strong>{c}ª Classe</strong>
                <small>{c <= 9 ? '1º Ciclo' : '2º Ciclo'}</small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <footer className="landing__rodape">
        <div className="container landing__rodape-inner">
          <Logo />
          <nav className="landing__rodape-links">
            <button type="button" onClick={() => setInfo('sobre')}>Sobre</button>
            <button type="button" onClick={() => setInfo('termos')}>Termos e Privacidade</button>
            <button type="button" onClick={() => setInfo('doar')}>Doar</button>
            <button type="button" onClick={() => setContactos(true)}>Contactos</button>
          </nav>
          <p>© {new Date().getFullYear()} {SITE.nome} · {SITE.subtitulo}</p>
        </div>
      </footer>

      <ModalInfo slug={info} aoFechar={() => setInfo(null)} />
      <ModalContactos aberto={contactos} aoFechar={() => setContactos(false)} />
    </div>
  );
}
