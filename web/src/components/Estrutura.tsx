'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { IconeVoltar } from './Icones';
import BarraNavegacao from './BarraNavegacao';

interface Props {
  titulo: string;
  subtitulo?: string;
  /** Destino do botão voltar. Se omitido usa o histórico. */
  voltarPara?: string;
  children: ReactNode;
  /** Mostra a barra inferior Home / Biblioteca / Perfil */
  comNavegacao?: boolean;
}

/** Estrutura das páginas internas: barra superior com voltar + conteúdo + navegação inferior. */
export default function Estrutura({ titulo, subtitulo, voltarPara, children, comNavegacao = true }: Props) {
  const router = useRouter();

  return (
    <div className={`app${comNavegacao ? ' app--com-nav' : ''}`}>
      <header className="barra-topo">
        {voltarPara ? (
          <Link href={voltarPara} className="botao-icone" aria-label="Voltar">
            <IconeVoltar />
          </Link>
        ) : (
          <button type="button" className="botao-icone" aria-label="Voltar" onClick={() => router.back()}>
            <IconeVoltar />
          </button>
        )}
        <div className="barra-topo__textos">
          <h1>{titulo}</h1>
          {subtitulo && <p>{subtitulo}</p>}
        </div>
      </header>
      <main className="app__conteudo">{children}</main>
      {comNavegacao && <BarraNavegacao />}
    </div>
  );
}
