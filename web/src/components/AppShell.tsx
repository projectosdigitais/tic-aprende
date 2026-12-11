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
  faChartLine,
  faTriangleExclamation,
  faBookBookmark,
  faUser,
  faHeadset,
  faArrowLeft,
  faCircleInfo,
  faFileContract,
  faHeart,
  faRightFromBracket,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import Logo from './Logo';
import AvatarUtilizador from './AvatarUtilizador';
import BarraNavegacao from './BarraNavegacao';
import MenuLateral from './MenuLateral';
import ModalContactos from './ModalContactos';
import { useAuth } from '@/context/AuthContext';
import { nomeClasse } from '@/lib/util';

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
  { href: '/progresso/', rotulo: 'Progresso', icone: faChartLine },
  { href: '/meus-erros/', rotulo: 'Meus Erros', icone: faTriangleExclamation },
  { href: '/biblioteca/', rotulo: 'Biblioteca', icone: faBookBookmark },
  { href: '/perfil/', rotulo: 'Perfil', icone: faUser },
];

export default function AppShell({ titulo, subtitulo, voltarPara, modoDashboard = false, children }: Props) {
  const caminho = (usePathname() || '/').replace(/\/+$/, '') + '/';
  const router = useRouter();
  const { utilizador, perfil, ehAdmin, sair } = useAuth();
  const [menu, setMenu] = useState(false);
  const [contactos, setContactos] = useState(false);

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
          {ehAdmin && (
            <Link href="/admin/" className={`sidebar__link sidebar__link--admin${caminho.startsWith('/admin/') ? ' activo' : ''}`}>
              <FontAwesomeIcon icon={faShieldHalved} className="sidebar__icone" />
              <span>Administração</span>
            </Link>
          )}
        </nav>

        <div className="sidebar__sec">
          <button type="button" className="sidebar__mini" onClick={() => setContactos(true)}>
            <FontAwesomeIcon icon={faHeadset} /> Contactos
          </button>
          <Link href="/sobre/" className={`sidebar__mini${caminho.startsWith('/sobre/') ? ' activo' : ''}`}>
            <FontAwesomeIcon icon={faCircleInfo} /> Sobre
          </Link>
          <Link href="/termos/" className={`sidebar__mini${caminho.startsWith('/termos/') ? ' activo' : ''}`}>
            <FontAwesomeIcon icon={faFileContract} /> Termos e Privacidade
          </Link>
          <Link href="/doar/" className={`sidebar__mini${caminho.startsWith('/doar/') ? ' activo' : ''}`}>
            <FontAwesomeIcon icon={faHeart} /> Doar
          </Link>
        </div>

        {perfil && (
          <div className="sidebar__user">
            <AvatarUtilizador uid={utilizador?.uid} nome={perfil.nome} tamanho="sm" />
            <div className="sidebar__user-info">
              <strong>{perfil.nome}</strong>
              <small>
                {perfil.nivel === 'professor' ? 'Professor' : 'Estudante'} · {nomeClasse(perfil.classe)}
              </small>
            </div>
            <button
              type="button"
              className="btn-icone btn-icone--sm"
              onClick={terminar}
              title="Terminar sessão"
              aria-label="Terminar sessão"
            >
              <FontAwesomeIcon icon={faRightFromBracket} />
            </button>
          </div>
        )}
      </aside>

      {/* Coluna Principal com Header Azul Curvo Moderno */}
      <div className="shell__main">
        <div className="header-curvo-wrap">
          {modoDashboard ? (
            <header className="topbar topbar--dash">
              <div className="topbar__esq">
                <button type="button" className="btn-icone btn-icone--topo" aria-label="Abrir menu" onClick={() => setMenu(true)}>
                  <FontAwesomeIcon icon={faBars} />
                </button>
                <div className="topbar__marca">
                  <span className="topbar__nome">
                    TIC<span>-</span>APRENDE
                  </span>
                  <small>Manual Digital de TIC</small>
                </div>
              </div>
              <button type="button" className="btn btn--contactos-topo" onClick={() => setContactos(true)}>
                <FontAwesomeIcon icon={faHeadset} /> <span>Contactos</span>
              </button>
            </header>
          ) : (
            <header className="topbar">
              <div className="topbar__esq">
                {voltarPara ? (
                  <Link href={voltarPara} className="btn-icone btn-icone--topo" aria-label="Voltar">
                    <FontAwesomeIcon icon={faArrowLeft} />
                  </Link>
                ) : (
                  <button type="button" className="btn-icone btn-icone--topo" aria-label="Voltar" onClick={() => router.back()}>
                    <FontAwesomeIcon icon={faArrowLeft} />
                  </button>
                )}
                <div className="topbar__textos">
                  <h1>{titulo}</h1>
                  {subtitulo && <p>{subtitulo}</p>}
                </div>
              </div>
              <button type="button" className="btn-icone btn-icone--topo so-mobile" aria-label="Abrir menu" onClick={() => setMenu(true)}>
                <FontAwesomeIcon icon={faBars} />
              </button>
            </header>
          )}
          {/* Curva suave na base do cabeçalho azul */}
          <svg
            className="header-curvo-svg"
            viewBox="0 0 1440 36"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0,0 C360,36 1080,36 1440,0 L1440,36 L0,36 Z" fill="var(--bg)" />
          </svg>
        </div>

        <main className="shell__conteudo">{children}</main>
      </div>

      {/* Bottom Navigation (Mobile/Tablet): Home, Progresso, Biblioteca, Perfil */}
      <BarraNavegacao />

      <MenuLateral aberto={menu} aoFechar={() => setMenu(false)} aoAbrirContactos={() => setContactos(true)} />
      <ModalContactos aberto={contactos} aoFechar={() => setContactos(false)} />
    </div>
  );
}
