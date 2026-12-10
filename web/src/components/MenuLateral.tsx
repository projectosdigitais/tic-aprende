'use client';

import Modal from './Modal';
import { IconeSeta } from './Icones';
import type { SlugInfo } from './ModalInfo';

const ITENS: { slug: SlugInfo; rotulo: string; detalhe: string }[] = [
  { slug: 'sobre', rotulo: 'Sobre', detalhe: 'O projecto e a nossa missão' },
  { slug: 'termos', rotulo: 'Termos de uso', detalhe: 'Regras e privacidade' },
  { slug: 'doar', rotulo: 'Doar', detalhe: 'Apoie o TIC-APRENDE' },
];

interface Props {
  aberto: boolean;
  aoFechar: () => void;
  aoAbrirInfo: (slug: SlugInfo) => void;
}

export default function MenuLateral({ aberto, aoFechar, aoAbrirInfo }: Props) {
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Menu" variante="lado">
      <nav aria-label="Menu">
        <ul className="menu-lista">
          {ITENS.map((i) => (
            <li key={i.slug}>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  aoFechar();
                  aoAbrirInfo(i.slug);
                }}
              >
                <span>
                  <strong>{i.rotulo}</strong>
                  <small>{i.detalhe}</small>
                </span>
                <IconeSeta />
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <p className="menu-rodape">TIC-APRENDE · Manual Digital de TIC</p>
    </Modal>
  );
}
