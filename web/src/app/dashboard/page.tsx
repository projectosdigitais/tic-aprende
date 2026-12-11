'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBookOpen,
  faPenToSquare,
  faTriangleExclamation,
  faArrowRight,
  faSliders,
  faFilePdf,
} from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import ModalClasse from '@/components/ModalClasse';
import { useAuth } from '@/context/AuthContext';
import { useApi } from '@/lib/useApi';
import { SITE } from '@/data/site';
import { nomeClasse, primeiroNome, saudacao } from '@/lib/util';
import type { ErroGuardado } from '@/lib/tipos';

function Painel() {
  const { perfil } = useAuth();
  const [modalClasses, setModalClasses] = useState(false);
  const [cumprimento, setCumprimento] = useState(() => saudacao());
  const { dados: dadosErros } = useApi<{ erros: ErroGuardado[] }>('/meus-erros', 'auth');

  useEffect(() => {
    const t = setInterval(() => setCumprimento(saudacao()), 60_000);
    return () => clearInterval(t);
  }, []);

  if (!perfil) return null;
  const ehProfessor = perfil.nivel === 'professor';
  const totalErros = dadosErros?.erros.length ?? 0;

  return (
    <AppShell modoDashboard>
      {/* Saudação limpa numa única linha de tamanho uniforme */}
      <section className="dash-saudacao">
        <h2 className="dash-saudacao__linha">
          {cumprimento}, {primeiroNome(perfil.nome)}
        </h2>
      </section>

      <section className="dash-accoes">
        {/* Botão principal: Estudar conteúdo com efeito clicável subtil */}
        <button type="button" className="card-estudar" onClick={() => setModalClasses(true)}>
          <div className="card-estudar__esq">
            <span className="card-estudar__icone">
              <FontAwesomeIcon icon={faBookOpen} />
            </span>
            <div>
              <strong>Estudar conteúdo</strong>
              <p>Seleccione a classe (7ª à 12ª), filtre unidades, temas e subtemas</p>
            </div>
          </div>
          <span className="card-estudar__seta" aria-hidden>
            <FontAwesomeIcon icon={faArrowRight} />
          </span>
        </button>

        {/* Dois botões lado a lado: Iniciar exercícios | Meus Erros */}
        <div className="dash-dupla">
          <Link href={`/exercicios/?classe=${perfil.classe ?? 7}`} className="card-atalho card-atalho--exercicios">
            <div className="card-atalho__topo">
              <span className="card-atalho__icone">
                <FontAwesomeIcon icon={faPenToSquare} />
              </span>
              <FontAwesomeIcon icon={faArrowRight} className="card-atalho__seta" />
            </div>
            <strong>Iniciar exercícios</strong>
            <small>Questões oficiais do programa com nota 0–20</small>
          </Link>

          <Link href="/meus-erros/" className="card-atalho card-atalho--erros">
            <div className="card-atalho__topo">
              <span className="card-atalho__icone">
                <FontAwesomeIcon icon={faTriangleExclamation} />
              </span>
              {totalErros > 0 ? (
                <span className="contador-erros">{totalErros}</span>
              ) : (
                <FontAwesomeIcon icon={faArrowRight} className="card-atalho__seta" />
              )}
            </div>
            <strong>Meus Erros</strong>
            <small>Revê o que erraste com explicação resumida</small>
          </Link>
        </div>
      </section>

      <blockquote className="dash-lema">
        <span>{SITE.lema}</span>
      </blockquote>

      <Link href={`/estudar/?classe=${perfil.classe ?? 7}`} className="card-continuar">
        <span className="card-continuar__icone">
          <FontAwesomeIcon icon={faFilePdf} />
        </span>
        <div className="card-continuar__textos">
          <strong>
            {ehProfessor
              ? `Preparar aula e baixar apontamento PDF (${nomeClasse(perfil.classe)})`
              : `Estudar e baixar apontamento PDF (${nomeClasse(perfil.classe)})`}
          </strong>
          <small>
            {ehProfessor
              ? 'Modo Professor · Gere apontamentos oficiais em PDF com cabeçalho TIC-APRENDE'
              : 'Filtre unidades e subtemas e baixe o apontamento em PDF para estudar offline'}
          </small>
        </div>
        <FontAwesomeIcon icon={faArrowRight} className="card-continuar__seta" />
      </Link>

      <ModalClasse
        aberto={modalClasses}
        aoFechar={() => setModalClasses(false)}
        destaque={perfil.classe}
        destino={(c) => `/estudar/?classe=${c}`}
      />
    </AppShell>
  );
}

export default function PaginaDashboard() {
  return (
    <RotaProtegida>
      <Painel />
    </RotaProtegida>
  );
}
