'use client';

import { useEffect, useState } from 'react';
import { api } from './api';
import type { ConfigApp } from './tipos';

let pedido: Promise<ConfigApp> | null = null;

/** Textos e contactos do site, carregados do D1 (com cache em memória). */
export function useConfig(): ConfigApp | null {
  const [config, setConfig] = useState<ConfigApp | null>(null);

  useEffect(() => {
    let vivo = true;
    if (!pedido) {
      pedido = api<ConfigApp>('/config', { autenticado: false }).catch((e) => {
        pedido = null;
        throw e;
      });
    }
    pedido.then((c) => vivo && setConfig(c)).catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, []);

  return config;
}

export function texto(config: ConfigApp | null, chave: string, padrao: string): string {
  return config?.configuracoes[chave] || padrao;
}
