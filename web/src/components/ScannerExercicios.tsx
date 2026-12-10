'use client';

import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMicrochip } from '@fortawesome/free-solid-svg-icons';

const FASES = [
  'A analisar os subtemas seleccionados…',
  'A rastrear o banco de perguntas no D1…',
  'A sortear questões aleatórias equilibradas…',
  'A preparar o teu teste interactivo…',
];

export default function ScannerExercicios({ quantidade }: { quantidade: number }) {
  const [fase, setFase] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setFase((f) => (f + 1) % FASES.length), 650);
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
        <h3>A gerar {quantidade} {quantidade === 1 ? 'pergunta' : 'perguntas'}</h3>
        <p className="scanner-fase">{FASES[fase]}</p>
      </div>
    </div>
  );
}
