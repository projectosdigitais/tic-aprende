'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';

interface Props {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  children: ReactNode;
  variante?: 'centro' | 'lado' | 'largo';
}

export default function Modal({ aberto, aoFechar, titulo, children, variante = 'centro' }: Props) {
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
          <button type="button" className="btn-icone" onClick={aoFechar} aria-label="Fechar">
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>
        <div className="modal__corpo">{children}</div>
      </div>
    </dialog>
  );
}
