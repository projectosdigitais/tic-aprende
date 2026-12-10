'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBars,
  faHouse,
  faBookOpen,
  faPenToSquare,
  faTriangleExclamation,
  faBookBookmark,
  faUser,
  faHeadset,
  faArrowLeft,
  faCircleInfo,
  faFileContract,
  faHeart,
  faRightFromBracket,
} from '@fortawesome/free-solid-svg-icons';
import Logo from './Logo';
import BarraNavegacao from './BarraNavegacao';
import MenuLateral from './MenuLateral';
import ModalContactos from './ModalContactos';
import ModalInfo from './ModalInfo';
import { useAuth } from '@/context/AuthContext';
import { nomeClasse } from '@/lib/util';
import type { SlugInfo } from '@/data/site';

interface Props {
  titulo?: string;
  subtitulo?: string;
  voltarPara?: string;
  modoDashboard?: boolean;
  children: ReactNode;
}

const LINKS_SIDEBAR = [
  { href: '/dashboard/', rotulo: 'Home', icone: faHouse },
  { href: '/estudar/', rotulo: 'Estudar conteúdo', icone: faBookOpen },
  { href: '/exercicios/', rotulo: 'Exercícios', icone: faPenToSquare },
  { href: '/meus-erros/', rotulo: 'Meus Erros', icone: faTriangleExclamation },
  { href: '/biblioteca/', rotulo: 'Biblioteca', icone: faBookBookmark },
  { href: '/perfil/', rotulo: 'Perfil', icone: faUser },
];

export default function AppShell({ titulo, subtitulo, voltarPara, modoDashboard = false, children }: Props) {
  const caminho = (usePathname() || '/').replace(/\/+$/, '') + '/';
  const router = useRouter();
  const { perfil, sair } = useAuth();
  const [menu, setMenu] = useState(false);
  const [contactos, setContactos] = useState(false);
  const [info, setInfo] = useState<SlugInfo | null>(null);

  async function terminar() {
    await sair();
    router.replace('/');
  }

  return (
    <div className="shell">
      {/* Sidebar fixa em Desktop (>= 960px) */}
      <aside className="sidebar" aria-label="Navegação lateral">
        <div className="sidebar__topo">
          <Logo href="/dashboard/" />
          <span className="sidebar__sub">Manual Digital de TIC</span>
        </div>

        <nav className="sidebar__nav">
          {LINKS_SIDEBAR.map((item) => {
            const activo = caminho.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={`sidebar__link${activo ? ' activo' : ''}`}>
                <FontAwesomeIcon icon={item.icone} className="sidebar__icone" />
                <span>{item.rotulo}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar__sec">
          <button type="button" className="sidebar__mini" onClick={() => setContactos(true)}>
            <FontAwesomeIcon icon={faHeadset} /> Contactos
          </button>
          <button type="button" className="sidebar__mini" onClick={() => setInfo('sobre')}>
            <FontAwesomeIcon icon={faCircleInfo} /> Sobre
          </button>
          <button type="button" className="sidebar__mini" onClick={() => setInfo('termos')}>
            <FontAwesomeIcon icon={faFileContract} /> Termos e Privacidade
          </button>
          <button type="button" className="sidebar__mini" onClick={() => setInfo('doar')}>
            <FontAwesomeIcon icon={faHeart} /> Doar
          </button>
        </div>

        {perfil && (
          <div className="sidebar__user">
            <span className="avatar avatar--sm">{perfil.nome.trim().charAt(0).toUpperCase()}</span>
            <div className="sidebar__user-info">
              <strong>{perfil.nome}</strong>
              <small>{nomeClasse(perfil.classe)}</small>
            </div>
            <button type="button" className="btn-icone btn-icone--sm" onClick={terminar} title="Terminar sessão" aria-label="Terminar sessão">
              <FontAwesomeIcon icon={faRightFromBracket} />
            </button>
          </div>
        )}
      </aside>

      {/* Coluna Principal */}
      <div className="shell__main">
        {modoDashboard ? (
          <header className="topbar topbar--dash">
            <div className="topbar__esq">
              <button type="button" className="btn-icone" aria-label="Abrir menu" onClick={() => setMenu(true)}>
                <FontAwesomeIcon icon={faBars} />
              </button>
              <div className="topbar__marca">
                <span className="topbar__nome">TIC<span>-</span>APRENDE</span>
                <small>Manual Digital de TIC</small>
              </div>
            </div>
            <button type="button" className="btn btn--contactos" onClick={() => setContactos(true)}>
              <FontAwesomeIcon icon={faHeadset} /> <span>Contactos</span>
            </button>
          </header>
        ) : (
          <header className="topbar">
            <div className="topbar__esq">
              {voltarPara ? (
                <Link href={voltarPara} className="btn-icone" aria-label="Voltar">
                  <FontAwesomeIcon icon={faArrowLeft} />
                </Link>
              ) : (
                <button type="button" className="btn-icone" aria-label="Voltar" onClick={() => router.back()}>
                  <FontAwesomeIcon icon={faArrowLeft} />
                </button>
              )}
              <div className="topbar__textos">
                <h1>{titulo}</h1>
                {subtitulo && <p>{subtitulo}</p>}
              </div>
            </div>
            <button type="button" className="btn-icone so-mobile" aria-label="Abrir menu" onClick={() => setMenu(true)}>
              <FontAwesomeIcon icon={faBars} />
            </button>
          </header>
        )}

        <main className="shell__conteudo">{children}</main>
      </div>

      {/* Bottom Navigation (Mobile/Tablet) */}
      <BarraNavegacao />

      <MenuLateral aberto={menu} aoFechar={() => setMenu(false)} aoAbrirInfo={setInfo} aoAbrirContactos={() => setContactos(true)} />
      <ModalContactos aberto={contactos} aoFechar={() => setContactos(false)} />
      <ModalInfo slug={info} aoFechar={() => setInfo(null)} />
    </div>
  );
}
