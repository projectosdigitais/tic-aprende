'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { IconeFechar } from './Icones';

interface Props {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  children: ReactNode;
  /** "baixo" = folha que sobe do fundo; "lado" = gaveta lateral (menu) */
  variante?: 'baixo' | 'lado';
}

/** Modal acessível baseado no <dialog> nativo (Esc fecha, foco preso, backdrop clicável). */
export default function Modal({ aberto, aoFechar, titulo, children, variante = 'baixo' }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      className={`modal modal--${variante}`}
      aria-label={titulo}
      onClose={aoFechar}
      onClick={(e) => {
        if (e.target === ref.current) aoFechar();
      }}
    >
      <div className="modal__caixa">
        <div className="modal__topo">
          <h2 className="modal__titulo">{titulo}</h2>
          <button type="button" className="botao-icone" onClick={aoFechar} aria-label="Fechar">
            <IconeFechar />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
