'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Aviso, Carregador } from './Estados';

/**
 * Protege páginas privadas:
 * - sem sessão → /entrar
 * - com sessão mas sem perfil → /criar-conta?etapa=perfil
 * (A protecção REAL está no Worker, que valida o token em cada pedido.)
 */
export default function RotaProtegida({ children }: { children: ReactNode }) {
  const { carregando, utilizador, perfil, erroPerfil, recarregarPerfil } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (carregando || erroPerfil) return;
    if (!utilizador) router.replace('/entrar/');
    else if (!perfil) router.replace('/criar-conta/?etapa=perfil');
  }, [carregando, utilizador, perfil, erroPerfil, router]);

  if (erroPerfil && utilizador) {
    return (
      <div className="ecra-centro">
        <Aviso mensagem={erroPerfil} aoRepetir={() => void recarregarPerfil()} />
      </div>
    );
  }

  if (carregando || !utilizador || !perfil) {
    return (
      <div className="ecra-centro">
        <Carregador texto="A verificar sessão…" />
      </div>
    );
  }

  return <>{children}</>;
}
