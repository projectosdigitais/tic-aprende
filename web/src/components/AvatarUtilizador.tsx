'use client';

import { useEffect, useState } from 'react';
import { EVENTO_FOTO_LOCAL, obterFotoLocal } from '@/lib/util';

interface Props {
  uid?: string | null;
  nome: string;
  tamanho?: 'sm' | 'md' | 'lg';
}

export default function AvatarUtilizador({ uid, nome, tamanho = 'sm' }: Props) {
  const [foto, setFoto] = useState<string | null>(null);

  useEffect(() => {
    const actualizar = () => setFoto(obterFotoLocal(uid));
    actualizar();
    window.addEventListener(EVENTO_FOTO_LOCAL, actualizar);
    return () => window.removeEventListener(EVENTO_FOTO_LOCAL, actualizar);
  }, [uid]);

  const inicial = (nome || 'T').trim().charAt(0).toUpperCase();

  return (
    <span className={`avatar avatar--${tamanho}`} aria-hidden>
      {foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={foto} alt="" className="avatar__img" />
      ) : (
        inicial
      )}
    </span>
  );
}
