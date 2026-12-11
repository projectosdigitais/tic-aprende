'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCircleInfo,
  faFileContract,
  faHeart,
  faChevronRight,
  faRightFromBracket,
  faHeadset,
  faBookOpen,
  faPenToSquare,
  faTriangleExclamation,
  faChartLine,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import Modal from './Modal';
import AvatarUtilizador from './AvatarUtilizador';
import { useAuth } from '@/context/AuthContext';
import { nomeClasse } from '@/lib/util';

interface Props {
  aberto: boolean;
  aoFechar: () => void;
  aoAbrirContactos?: () => void;
}

const LINKS_ESTUDO = [
  { href: '/estudar/', rotulo: 'Estudar conteúdo', icone: faBookOpen },
  { href: '/exercicios/', rotulo: 'Iniciar exercícios', icone: faPenToSquare },
  { href: '/progresso/', rotulo: 'Meu Progresso', icone: faChartLine },
  { href: '/meus-erros/', rotulo: 'Meus Erros', icone: faTriangleExclamation },
];

const LINKS_INSTITUCIONAIS = [
  { href: '/sobre/', rotulo: 'Sobre o TIC-APRENDE', icone: faCircleInfo },
  { href: '/termos/', rotulo: 'Termos e Privacidade', icone: faFileContract },
  { href: '/doar/', rotulo: 'Apoiar / Doar', icone: faHeart },
];

export default function MenuLateral({ aberto, aoFechar, aoAbrirContactos }: Props) {
  const router = useRouter();
  const caminho = (usePathname() || '/').replace(/\/+$/, '') + '/';
  const { utilizador, perfil, ehAdmin, sair } = useAuth();

  async function terminar() {
    aoFechar();
    await sair();
    router.replace('/');
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Menu" variante="lado">
      {perfil && (
        <Link href="/perfil/" className="drawer-perfil" onClick={aoFechar}>
          <AvatarUtilizador uid={utilizador?.uid} nome={perfil.nome} tamanho="sm" />
          <div className="drawer-perfil__info">
            <strong>{perfil.nome}</strong>
            <small>
              {perfil.nivel === 'professor' ? 'Professor' : 'Estudante'} · {nomeClasse(perfil.classe)}
            </small>
          </div>
          <FontAwesomeIcon icon={faChevronRight} className="menu-item__seta" />
        </Link>
      )}

      <nav aria-label="Atalhos rápidos" className="drawer-seccao">
        <span className="drawer-rotulo">Aprendizagem</span>
        <ul className="menu-lista">
          {LINKS_ESTUDO.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`menu-item${caminho.startsWith(item.href) ? ' activo' : ''}`}
                onClick={aoFechar}
              >
                <span className="menu-item__icone">
                  <FontAwesomeIcon icon={item.icone} />
                </span>
                <span className="menu-item__label">{item.rotulo}</span>
                <FontAwesomeIcon icon={faChevronRight} className="menu-item__seta" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Menu institucional" className="drawer-seccao">
        <span className="drawer-rotulo">Plataforma</span>
        <ul className="menu-lista">
          {ehAdmin && (
            <li>
              <Link
                href="/admin/"
                className={`menu-item menu-item--admin${caminho.startsWith('/admin/') ? ' activo' : ''}`}
                onClick={aoFechar}
              >
                <span className="menu-item__icone">
                  <FontAwesomeIcon icon={faShieldHalved} />
                </span>
                <span className="menu-item__label">Painel Administrativo</span>
                <FontAwesomeIcon icon={faChevronRight} className="menu-item__seta" />
              </Link>
            </li>
          )}
          {LINKS_INSTITUCIONAIS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`menu-item${caminho.startsWith(item.href) ? ' activo' : ''}`}
                onClick={aoFechar}
              >
                <span className="menu-item__icone">
                  <FontAwesomeIcon icon={item.icone} />
                </span>
                <span className="menu-item__label">{item.rotulo}</span>
                <FontAwesomeIcon icon={faChevronRight} className="menu-item__seta" />
              </Link>
            </li>
          ))}

          {aoAbrirContactos && (
            <li>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  aoFechar();
                  aoAbrirContactos();
                }}
              >
                <span className="menu-item__icone">
                  <FontAwesomeIcon icon={faHeadset} />
                </span>
                <span className="menu-item__label">Contactos e Suporte</span>
                <FontAwesomeIcon icon={faChevronRight} className="menu-item__seta" />
              </button>
            </li>
          )}
        </ul>
      </nav>

      <div className="drawer-rodape">
        {perfil && (
          <button type="button" className="btn btn--fantasma-perigo btn--sm btn--bloco" onClick={terminar}>
            <FontAwesomeIcon icon={faRightFromBracket} /> Terminar sessão
          </button>
        )}
        <p className="drawer-assinatura">TIC-APRENDE · Manual Digital de TIC</p>
      </div>
    </Modal>
  );
}
