'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconeBiblioteca, IconeCasa, IconePerfil } from './Icones';

const ITENS = [
  { href: '/dashboard/', rotulo: 'Home', Icone: IconeCasa },
  { href: '/biblioteca/', rotulo: 'Biblioteca', Icone: IconeBiblioteca },
  { href: '/perfil/', rotulo: 'Perfil', Icone: IconePerfil },
];

export default function BarraNavegacao() {
  const caminho = (usePathname() || '/').replace(/\/+$/, '') + '/';

  return (
    <nav className="nav-inferior" aria-label="Navegação principal">
      {ITENS.map(({ href, rotulo, Icone }) => {
        const activo = caminho.startsWith(href);
        return (
          <Link key={href} href={href} className={`nav-inferior__item${activo ? ' activo' : ''}`} aria-current={activo ? 'page' : undefined}>
            <Icone />
            <span>{rotulo}</span>
          </Link>
        );
      })}
    </nav>
  );
}
