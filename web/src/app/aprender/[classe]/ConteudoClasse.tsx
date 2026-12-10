'use client';

import Link from 'next/link';
import RotaProtegida from '@/components/RotaProtegida';
import Estrutura from '@/components/Estrutura';
import { Aviso, Carregador, Vazio } from '@/components/Estados';
import { IconeRelogio, IconeSeta } from '@/components/Icones';
import { useApi } from '@/lib/useApi';
import { CLASSES } from '@/lib/util';
import type { LicaoResumo, Unidade } from '@/lib/tipos';

type Resposta = { classe: { id: number; nome: string; descricao: string }; unidades: Unidade[] };

function agruparPorTema(licoes: LicaoResumo[]) {
  const grupos: { tema: string; itens: LicaoResumo[] }[] = [];
  for (const l of licoes) {
    const nomeTema = l.tema?.trim() || '';
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.tema === nomeTema) ultimo.itens.push(l);
    else grupos.push({ tema: nomeTema, itens: [l] });
  }
  return grupos;
}

function Lista({ classe }: { classe: number }) {
  const { dados, erro, carregando, repetir } = useApi<Resposta>(`/classes/${classe}/unidades`);

  return (
    <Estrutura titulo={`${classe}ª Classe`} subtitulo={dados?.classe.descricao} voltarPara="/dashboard/">
      <nav className="abas" aria-label="Classes">
        {CLASSES.map((c) => (
          <Link key={c} href={`/aprender/${c}/`} className={c === classe ? 'activa' : ''}>
            {c}ª
          </Link>
        ))}
      </nav>

      {carregando && <Carregador />}
      {erro && <Aviso mensagem={erro} aoRepetir={repetir} />}
      {dados && dados.unidades.length === 0 && (
        <Vazio titulo="Ainda sem conteúdos" texto="Os conteúdos desta classe serão publicados em breve." />
      )}

      {dados?.unidades.map((u, i) => {
        const grupos = agruparPorTema(u.licoes);
        const numero = u.numero ?? i + 1;
        return (
          <section key={u.id} className="unidade">
            {u.trimestre && <p className="trimestre-titulo">{u.trimestre}</p>}
            <div className="unidade__cabeca">
              <span className="unidade__numero">{String(numero).padStart(2, '0')}</span>
              <div>
                <h2>{u.titulo}</h2>
                {u.descricao && <p>{u.descricao}</p>}
              </div>
            </div>
            {u.licoes.length === 0 ? (
              <Vazio titulo="Sem lições publicadas" />
            ) : (
              grupos.map((g, gIdx) => (
                <div key={`${u.id}-${gIdx}`} className="tema-grupo">
                  {g.tema && <h3 className="tema-grupo__titulo">{g.tema}</h3>}
                  <ul className="lista-cartoes">
                    {g.itens.map((l, j) => (
                      <li key={l.id}>
                        <Link href={`/aprender/licao/?id=${encodeURIComponent(l.slug)}`} className="item-licao">
                          <span className="item-licao__ordem">{j + 1}</span>
                          <span className="item-licao__textos">
                            <strong>{l.subtema || l.titulo}</strong>
                            <small>{l.resumo}</small>
                            <span className="meta">
                              <IconeRelogio /> {l.duracao_min} min
                            </span>
                          </span>
                          <IconeSeta />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </section>
        );
      })}

      {dados && dados.unidades.length > 0 && (
        <Link href={`/exercicios/?classe=${classe}`} className="botao botao--mostarda botao--bloco mt">
          Praticar exercícios da {classe}ª Classe
        </Link>
      )}
    </Estrutura>
  );
}

export default function ConteudoClasse({ classe }: { classe: number }) {
  return (
    <RotaProtegida>
      <Lista classe={classe} />
    </RotaProtegida>
  );
}
