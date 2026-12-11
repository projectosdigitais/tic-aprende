'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHouse, faChartLine, faBookBookmark, faUser } from '@fortawesome/free-solid-svg-icons';

const ITENS = [
  { href: '/dashboard/', rotulo: 'Home', icone: faHouse },
  { href: '/progresso/', rotulo: 'Progresso', icone: faChartLine },
  { href: '/biblioteca/', rotulo: 'Biblioteca', icone: faBookBookmark },
  { href: '/perfil/', rotulo: 'Perfil', icone: faUser },
];

export default function BarraNavegacao() {
  const caminho = (usePathname() || '/').replace(/\/+$/, '') + '/';

  return (
    <nav className="nav-inferior" aria-label="Navegação principal">
      {ITENS.map((item) => {
        const activo = caminho.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-inferior__item${activo ? ' activo' : ''}`}
            aria-current={activo ? 'page' : undefined}
          >
            <span className="nav-inferior__pilula">
              <FontAwesomeIcon icon={item.icone} className="nav-inferior__icone" />
            </span>
            <span>{item.rotulo}</span>
          </Link>
        );
      })}
    </nav>
  );
}
