'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { obterAuth } from '@/lib/firebase';
import { api, ErroApi } from '@/lib/api';
import type { Perfil } from '@/lib/tipos';

interface EstadoAuth {
  /** true enquanto se verifica a sessão e o perfil */
  carregando: boolean;
  utilizador: User | null;
  perfil: Perfil | null;
  erroPerfil: string | null;
  recarregarPerfil: () => Promise<Perfil | null>;
  definirPerfil: (p: Perfil) => void;
  sair: () => Promise<void>;
}

const ContextoAuth = createContext<EstadoAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [utilizador, setUtilizador] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [erroPerfil, setErroPerfil] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const pedidoActual = useRef(0);

  const buscarPerfil = useCallback(async (): Promise<Perfil | null> => {
    const id = ++pedidoActual.current;
    try {
      const { perfil: p } = await api<{ perfil: Perfil }>('/perfil');
      if (id === pedidoActual.current) {
        setPerfil(p);
        setErroPerfil(null);
      }
      return p;
    } catch (e) {
      if (id === pedidoActual.current) {
        setPerfil(null);
        setErroPerfil(e instanceof ErroApi && e.estado === 404 ? null : 'Não foi possível carregar o perfil.');
      }
      return null;
    }
  }, []);

  useEffect(() => {
    const auth = obterAuth();
    return onAuthStateChanged(auth, async (u) => {
      setUtilizador(u);
      if (!u) {
        pedidoActual.current++;
        setPerfil(null);
        setErroPerfil(null);
        setCarregando(false);
        return;
      }
      setCarregando(true);
      await buscarPerfil();
      setCarregando(false);
    });
  }, [buscarPerfil]);

  const definirPerfil = useCallback((p: Perfil) => {
    pedidoActual.current++; // invalida pedidos antigos em curso
    setPerfil(p);
    setErroPerfil(null);
  }, []);

  const sair = useCallback(async () => {
    await signOut(obterAuth());
  }, []);

  return (
    <ContextoAuth.Provider
      value={{ carregando, utilizador, perfil, erroPerfil, recarregarPerfil: buscarPerfil, definirPerfil, sair }}
    >
      {children}
    </ContextoAuth.Provider>
  );
}

export function useAuth(): EstadoAuth {
  const ctx = useContext(ContextoAuth);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>.');
  return ctx;
}
