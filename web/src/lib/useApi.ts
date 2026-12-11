'use client';

import { useEffect, useState } from 'react';
import { apiAuth, apiBiblioteca, apiConteudos, ErroApi } from './api';

export function useApi<T>(caminho: string | null, destino: 'conteudos' | 'auth' | 'biblioteca' = 'conteudos') {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(Boolean(caminho));
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!caminho) {
      setCarregando(false);
      return;
    }
    const controlo = new AbortController();
    setCarregando(true);
    setErro(null);
    const fn = destino === 'auth' ? apiAuth : destino === 'biblioteca' ? apiBiblioteca : apiConteudos;
    fn<T>(caminho, { sinal: controlo.signal })
      .then((d) => setDados(d))
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setErro(e instanceof ErroApi ? e.message : 'Ocorreu um erro inesperado. Tente novamente.');
      })
      .finally(() => {
        if (!controlo.signal.aborted) setCarregando(false);
      });
    return () => controlo.abort();
  }, [caminho, destino, tentativa]);

  return { dados, erro, carregando, repetir: () => setTentativa((t) => t + 1) };
}
