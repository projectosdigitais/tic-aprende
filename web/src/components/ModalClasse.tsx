'use client';

import Link from 'next/link';
import Modal from './Modal';
import { CLASSES } from '@/lib/util';

interface Props {
  aberto: boolean;
  aoFechar: () => void;
  /** Classe do utilizador, destacada na grelha */
  destaque?: number | null;
  /** Monta o destino de cada classe */
  destino?: (classe: number) => string;
  titulo?: string;
}

export default function ModalClasse({
  aberto,
  aoFechar,
  destaque,
  destino = (c) => `/aprender/${c}/`,
  titulo = 'Seleccione a Classe',
}: Props) {
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo={titulo}>
      <div className="grelha-classes">
        {CLASSES.map((c) => (
          <Link
            key={c}
            href={destino(c)}
            className={`cartao-classe${destaque === c ? ' cartao-classe--minha' : ''}`}
            onClick={aoFechar}
          >
            <span className="cartao-classe__numero">{c}ª</span>
            <span className="cartao-classe__rotulo">Classe</span>
            {destaque === c && <span className="etiqueta">A minha</span>}
          </Link>
        ))}
      </div>
    </Modal>
  );
}
