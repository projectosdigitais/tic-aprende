'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { obterAuth } from '@/lib/firebase';
import { apiAuth, ErroApi } from '@/lib/api';
import type { Perfil } from '@/lib/tipos';

const CHAVE_CACHE = 'tic_aprende_perfil_ui';

function lerCache(): Perfil | null {
  if (typeof window === 'undefined') return null;
  try {
    const bruto = sessionStorage.getItem(CHAVE_CACHE);
    return bruto ? (JSON.parse(bruto) as Perfil) : null;
  } catch {
    return null;
  }
}

function gravarCache(p: Perfil | null) {
  if (typeof window === 'undefined') return;
  try {
    if (p) sessionStorage.setItem(CHAVE_CACHE, JSON.stringify(p));
    else sessionStorage.removeItem(CHAVE_CACHE);
  } catch {
    /* ignora storage indisponível */
  }
}

interface EstadoAuth {
  carregando: boolean;
  utilizador: User | null;
  perfil: Perfil | null;
  ehAdmin: boolean;
  erroPerfil: string | null;
  recarregarPerfil: () => Promise<Perfil | null>;
  definirPerfil: (p: Perfil) => void;
  sair: () => Promise<void>;
}

const ContextoAuth = createContext<EstadoAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [utilizador, setUtilizador] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(() => lerCache());
  const [ehAdmin, setEhAdmin] = useState(false);
  const [erroPerfil, setErroPerfil] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const pedidoActual = useRef(0);

  const verificarAdmin = useCallback(async () => {
    try {
      const r = await apiAuth<{ admin: boolean }>('/admin/verificar');
      setEhAdmin(Boolean(r.admin));
    } catch {
      setEhAdmin(false);
    }
  }, []);

  const buscarPerfil = useCallback(async (): Promise<Perfil | null> => {
    const id = ++pedidoActual.current;
    try {
      const { perfil: p } = await apiAuth<{ perfil: Perfil }>('/perfil');
      if (id === pedidoActual.current) {
        setPerfil(p);
        gravarCache(p);
        setErroPerfil(null);
      }
      void verificarAdmin();
      return p;
    } catch (e) {
      if (id === pedidoActual.current) {
        if (e instanceof ErroApi && e.estado === 404) {
          setPerfil(null);
          gravarCache(null);
          setErroPerfil(null);
          void verificarAdmin();
        } else {
          setErroPerfil('Não foi possível sincronizar o seu perfil.');
        }
      }
      return null;
    }
  }, [verificarAdmin]);

  useEffect(() => {
    const auth = obterAuth();
    return onAuthStateChanged(auth, async (u) => {
      setUtilizador(u);
      if (!u) {
        pedidoActual.current++;
        setPerfil(null);
        setEhAdmin(false);
        gravarCache(null);
        setErroPerfil(null);
        setCarregando(false);
        return;
      }
      await buscarPerfil();
      setCarregando(false);
    });
  }, [buscarPerfil]);

  const definirPerfil = useCallback((p: Perfil) => {
    pedidoActual.current++;
    setPerfil(p);
    gravarCache(p);
    setErroPerfil(null);
  }, []);

  const sair = useCallback(async () => {
    gravarCache(null);
    setEhAdmin(false);
    await signOut(obterAuth());
  }, []);

  return (
    <ContextoAuth.Provider
      value={{
        carregando,
        utilizador,
        perfil,
        ehAdmin,
        erroPerfil,
        recarregarPerfil: buscarPerfil,
        definirPerfil,
        sair,
      }}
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
