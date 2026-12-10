'use client';

import { useEffect, useState } from 'react';
import { api, ErroApi } from './api';

/** Hook genérico para GET na API com estados de carregamento/erro. */
export function useApi<T>(caminho: string | null, autenticado = true) {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(Boolean(caminho));
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!caminho) return;
    const controlo = new AbortController();
    setCarregando(true);
    setErro(null);
    api<T>(caminho, { autenticado, sinal: controlo.signal })
      .then((d) => setDados(d))
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setErro(e instanceof ErroApi ? e.message : 'Ocorreu um erro inesperado.');
      })
      .finally(() => {
        if (!controlo.signal.aborted) setCarregando(false);
      });
    return () => controlo.abort();
  }, [caminho, autenticado, tentativa]);

  return { dados, erro, carregando, repetir: () => setTentativa((t) => t + 1) };
}
