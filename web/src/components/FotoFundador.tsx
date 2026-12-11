'use client';

import { useState } from 'react';

export default function FotoFundador({ tamanho = 'lg' }: { tamanho?: 'sm' | 'lg' }) {
  const [erro, setErro] = useState(false);

  if (erro) {
    return (
      <div className={`fundador-foto fundador-foto--${tamanho} fundador-foto--fallback`} aria-hidden>
        <span>MJM</span>
      </div>
    );
  }

  return (
    <div className={`fundador-foto fundador-foto--${tamanho}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/admin.png"
        alt="Professor Manuel Joaquim Manuel — Fundador do TIC-APRENDE"
        onError={() => setErro(true)}
      />
    </div>
  );
}
