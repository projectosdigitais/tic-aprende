'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBookOpen,
  faPenToSquare,
  faTriangleExclamation,
  faArrowRight,
  faGraduationCap,
  faChalkboardUser,
  faSliders,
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
      <section className="dash-saudacao">
        <span className="dash-saudacao__dia">{cumprimento},</span>
        <h2>{primeiroNome(perfil.nome)}</h2>
        <div className="dash-saudacao__chips">
          <span className="badge badge--verde">
            <FontAwesomeIcon icon={ehProfessor ? faChalkboardUser : faGraduationCap} />{' '}
            {ehProfessor ? 'Professor' : 'Estudante'}
          </span>
          <span className="badge badge--neutro">{nomeClasse(perfil.classe)}</span>
          <span className="badge badge--suave">{perfil.escola}</span>
        </div>
      </section>

      <section className="dash-accoes">
        {/* Botão principal: Estudar conteúdo → Seleccione a Classe (7ª–12ª) */}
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
          <span className="card-estudar__seta">
            <FontAwesomeIcon icon={faArrowRight} />
          </span>
        </button>

        {/* Dois botões modernos lado a lado: Iniciar exercícios | Meus Erros */}
        <div className="dash-dupla">
          <Link href={`/exercicios/?classe=${perfil.classe ?? 7}`} className="card-atalho card-atalho--exercicios">
            <div className="card-atalho__topo">
              <span className="card-atalho__icone">
                <FontAwesomeIcon icon={faPenToSquare} />
              </span>
              <FontAwesomeIcon icon={faArrowRight} className="card-atalho__seta" />
            </div>
            <strong>Iniciar exercícios</strong>
            <small>Testes aleatórios com correcção na hora</small>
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
          <FontAwesomeIcon icon={faSliders} />
        </span>
        <div className="card-continuar__textos">
          <strong>Abrir filtros da {nomeClasse(perfil.classe)}</strong>
          <small>Ir directamente às unidades temáticas e subtemas da tua classe</small>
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
