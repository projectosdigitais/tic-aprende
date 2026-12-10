'use client';

import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStar, faArrowRight } from '@fortawesome/free-solid-svg-icons';
import Modal from './Modal';

interface Props {
  aberto: boolean;
  aoFechar: () => void;
  destaque?: number | null;
  destino?: (classe: number) => string;
  titulo?: string;
}

const CICLO_1 = [
  { n: 7, desc: 'Bases de TIC e Cidadania Digital' },
  { n: 8, desc: 'Software, Redes e Transacções' },
  { n: 9, desc: 'Aplicativos, Lógica e Scratch' },
];

const CICLO_2 = [
  { n: 10, desc: 'Web, Robótica, IA e Python' },
  { n: 11, desc: 'Base de Dados, PHP e STEM' },
  { n: 12, desc: 'Redes Práticas e Tec. Assistivas' },
];

export default function ModalClasse({
  aberto,
  aoFechar,
  destaque,
  destino = (c) => `/estudar/?classe=${c}`,
  titulo = 'Seleccione a Classe',
}: Props) {
  const renderGrupo = (rotulo: string, itens: { n: number; desc: string }[]) => (
    <div className="ciclo-grupo">
      <p className="ciclo-grupo__rotulo">{rotulo}</p>
      <div className="grelha-classes">
        {itens.map((item) => {
          const minha = destaque === item.n;
          return (
            <Link
              key={item.n}
              href={destino(item.n)}
              className={`cartao-classe${minha ? ' cartao-classe--minha' : ''}`}
              onClick={aoFechar}
            >
              <div className="cartao-classe__topo">
                <span className="cartao-classe__numero">{item.n}ª Classe</span>
                {minha ? (
                  <span className="pill-minha">
                    <FontAwesomeIcon icon={faStar} /> Minha
                  </span>
                ) : (
                  <FontAwesomeIcon icon={faArrowRight} className="cartao-classe__seta" />
                )}
              </div>
              <small>{item.desc}</small>
            </Link>
          );
        })}
      </div>
    </div>
  );

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo={titulo}>
      {renderGrupo('1º Ciclo do Ensino Secundário', CICLO_1)}
      {renderGrupo('2º Ciclo do Ensino Secundário', CICLO_2)}
    </Modal>
  );
}
