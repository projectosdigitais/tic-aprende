'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import RotaProtegida from '@/components/RotaProtegida';
import Estrutura from '@/components/Estrutura';
import GrelhaLivros from '@/components/GrelhaLivros';
import { Aviso, Carregador } from '@/components/Estados';
import { useAuth } from '@/context/AuthContext';
import { useApi } from '@/lib/useApi';
import { CLASSES, nomeClasse } from '@/lib/util';
import type { Livro } from '@/lib/tipos';

function Biblioteca() {
  const { perfil } = useAuth();
  const soMinha = useSearchParams().get('filtro') === 'minha';
  const [filtro, setFiltro] = useState<number | null>(() => (soMinha ? (perfil?.classe ?? null) : null));

  useEffect(() => {
    setFiltro(soMinha ? (perfil?.classe ?? null) : null);
  }, [soMinha, perfil?.classe]);

  const { dados, erro, carregando, repetir } = useApi<{ livros: Livro[] }>(
    filtro ? `/livros?classe=${filtro}` : '/livros'
  );

  return (
    <Estrutura
      titulo={soMinha ? 'Meus Livros' : 'Biblioteca'}
      subtitulo={filtro ? `Livros da ${nomeClasse(filtro)} e guias gerais` : 'Todos os livros do TIC-APRENDE'}
      voltarPara="/dashboard/"
    >
      <div className="abas" role="tablist" aria-label="Filtrar por classe">
        <button type="button" className={filtro === null ? 'activa' : ''} onClick={() => setFiltro(null)}>
          Todas
        </button>
        {CLASSES.map((c) => (
          <button key={c} type="button" className={filtro === c ? 'activa' : ''} onClick={() => setFiltro(c)}>
            {c}ª
          </button>
        ))}
      </div>

      {carregando && <Carregador />}
      {erro && <Aviso mensagem={erro} aoRepetir={repetir} />}
      {dados && !carregando && <GrelhaLivros livros={dados.livros} />}
    </Estrutura>
  );
}

export default function PaginaBiblioteca() {
  return (
    <RotaProtegida>
      <Suspense fallback={<Carregador />}>
        <Biblioteca />
      </Suspense>
    </RotaProtegida>
  );
}
