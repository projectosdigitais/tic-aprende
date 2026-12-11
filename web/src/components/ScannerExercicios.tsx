'use client';

import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMicrochip } from '@fortawesome/free-solid-svg-icons';

const FASES = [
  'A analisar os conteúdos curriculares seleccionados…',
  'A consultar o banco oficial de questões de TIC…',
  'A seleccionar perguntas alinhadas ao programa…',
  'A preparar o teu exercício interactivo…',
];

export default function ScannerExercicios({ quantidade }: { quantidade: number }) {
  const [fase, setFase] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setFase((f) => (f + 1) % FASES.length), 620);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="scanner-overlay" role="status" aria-live="polite">
      <div className="scanner-card">
        <div className="scanner-visao">
          <div className="scanner-linhas" aria-hidden>
            <span style={{ width: '78%' }} />
            <span style={{ width: '92%' }} />
            <span style={{ width: '64%' }} />
            <span style={{ width: '86%' }} />
            <span style={{ width: '55%' }} />
          </div>
          <div className="scanner-feixe" aria-hidden />
          <div className="scanner-centro">
            <FontAwesomeIcon icon={faMicrochip} />
          </div>
        </div>
        <h3>
          A preparar {quantidade} {quantidade === 1 ? 'questão oficial' : 'questões oficiais'}
        </h3>
        <p className="scanner-fase">{FASES[fase]}</p>
      </div>
    </div>
  );
}
