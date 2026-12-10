'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import RotaProtegida from '@/components/RotaProtegida';
import Estrutura from '@/components/Estrutura';
import { Aviso, Carregador, Vazio } from '@/components/Estados';
import { useAuth } from '@/context/AuthContext';
import { useApi } from '@/lib/useApi';
import { CLASSES } from '@/lib/util';
import type { ExercicioResumo } from '@/lib/tipos';

const NOMES_DIFICULDADE = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil' };

function ListaExercicios() {
  const { perfil } = useAuth();
  const q = Number(useSearchParams().get('classe'));
  const classe = CLASSES.includes(q as (typeof CLASSES)[number]) ? q : (perfil?.classe ?? 7);
  const { dados, erro, carregando, repetir } = useApi<{ exercicios: ExercicioResumo[] }>(`/exercicios?classe=${classe}`);

  return (
    <Estrutura titulo="Exercícios" subtitulo={`${classe}ª Classe`} voltarPara="/dashboard/">
      <nav className="abas" aria-label="Classes">
        {CLASSES.map((c) => (
          <Link key={c} href={`/exercicios/?classe=${c}`} className={c === classe ? 'activa' : ''}>
            {c}ª
          </Link>
        ))}
      </nav>

      {carregando && <Carregador />}
      {erro && <Aviso mensagem={erro} aoRepetir={repetir} />}
      {dados && dados.exercicios.length === 0 && (
        <Vazio titulo="Sem exercícios ainda" texto="Volte mais tarde — estamos a preparar novos desafios." />
      )}

      <ul className="lista-cartoes">
        {dados?.exercicios.map((e) => (
          <li key={e.id}>
            <Link href={`/exercicios/resolver/?id=${e.id}`} className="item-exercicio">
              <span className={`dificuldade dificuldade--${e.dificuldade}`}>{NOMES_DIFICULDADE[e.dificuldade]}</span>
              <h3>{e.titulo}</h3>
              <p>
                {e.descricao} · {e.total_perguntas} perguntas
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </Estrutura>
  );
}

export default function PaginaExercicios() {
  return (
    <RotaProtegida>
      <Suspense fallback={<Carregador />}>
        <ListaExercicios />
      </Suspense>
    </RotaProtegida>
  );
}
