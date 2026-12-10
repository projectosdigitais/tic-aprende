'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Aviso, SkeletonPainel } from './Estados';

export default function RotaProtegida({ children }: { children: ReactNode }) {
  const { carregando, utilizador, perfil, erroPerfil, recarregarPerfil } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (carregando || erroPerfil) return;
    if (!utilizador) router.replace('/entrar/');
    else if (!perfil) router.replace('/criar-conta/?etapa=perfil');
  }, [carregando, utilizador, perfil, erroPerfil, router]);

  if (erroPerfil && utilizador && !perfil) {
    return (
      <div className="ecra-centro">
        <Aviso mensagem={erroPerfil} aoRepetir={() => void recarregarPerfil()} />
      </div>
    );
  }

  // Se ainda está a hidratar, mostra Skeleton estrutural suave (sem "A verificar sessão…")
  if (!perfil) {
    return (
      <div className="shell-skeleton">
        <SkeletonPainel />
      </div>
    );
  }

  return <>{children}</>;
}
