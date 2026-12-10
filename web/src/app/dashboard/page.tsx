'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import RotaProtegida from '@/components/RotaProtegida';
import BarraNavegacao from '@/components/BarraNavegacao';
import MenuLateral from '@/components/MenuLateral';
import ModalContactos from '@/components/ModalContactos';
import ModalClasse from '@/components/ModalClasse';
import ModalInfo, { type SlugInfo } from '@/components/ModalInfo';
import { IconeContacto, IconeEstudo, IconeLapis, IconeLivro, IconeMenu, IconeSeta } from '@/components/Icones';
import { useAuth } from '@/context/AuthContext';
import { useConfig, texto } from '@/lib/useConfig';
import { nomeClasse, primeiroNome, saudacao } from '@/lib/util';

function Painel() {
  const { perfil } = useAuth();
  const config = useConfig();
  const [menu, setMenu] = useState(false);
  const [contactos, setContactos] = useState(false);
  const [classes, setClasses] = useState(false);
  const [info, setInfo] = useState<SlugInfo | null>(null);
  const [cumprimento, setCumprimento] = useState(() => saudacao());

  // Actualiza "Bom dia / Boa tarde / Boa noite" se a página ficar aberta
  useEffect(() => {
    const t = setInterval(() => setCumprimento(saudacao()), 60_000);
    return () => clearInterval(t);
  }, []);

  if (!perfil) return null;
  const ehProfessor = perfil.nivel === 'professor';

  return (
    <div className="app app--com-nav">
      <header className="painel__cabeca">
        <button type="button" className="botao-icone" aria-label="Abrir menu" onClick={() => setMenu(true)}>
          <IconeMenu />
        </button>
        <span className="painel__marca">
          TIC<span>-</span>APRENDE
        </span>
        <button type="button" className="botao-contactos" onClick={() => setContactos(true)}>
          <IconeContacto width={20} height={20} /> Contactos
        </button>
      </header>

      <p className="painel__subtitulo">{texto(config, 'subtitulo', 'Manual Digital de TIC')}</p>

      <main>
        <section className="saudacao">
          <small>{cumprimento},</small>
          <h2>
            <em>{primeiroNome(perfil.nome)}</em>
          </h2>
          <p>
            {ehProfessor ? 'Professor' : 'Estudante'} · {nomeClasse(perfil.classe)} · {perfil.escola}
          </p>
        </section>

        <button type="button" className="botao-estudar" onClick={() => setClasses(true)}>
          <span className="botao-estudar__icone">
            <IconeEstudo />
          </span>
          <span>
            <strong>Estudar conteúdo</strong>
            <small>Escolhe a classe e começa a lição</small>
          </span>
        </button>

        <div className="dupla">
          <Link href={`/exercicios/?classe=${perfil.classe ?? 7}`} className="mosaico">
            <IconeLapis />
            <strong>Iniciar exercícios</strong>
          </Link>
          <Link href="/biblioteca/?filtro=minha" className="mosaico mosaico--tijolo">
            <IconeLivro />
            <strong>Meus Livros</strong>
          </Link>
        </div>

        <p className="lema">{texto(config, 'slogan', 'Aprende a praticar e criar com TIC')}</p>

        <Link href={`/aprender/${perfil.classe ?? 7}/`} className="item-licao">
          <span className="item-licao__ordem">{perfil.classe ?? 7}ª</span>
          <span className="item-licao__textos">
            <strong>Continuar na {nomeClasse(perfil.classe)}</strong>
            <small>Ir directamente para as tuas unidades</small>
          </span>
          <IconeSeta />
        </Link>
      </main>

      <BarraNavegacao />

      <MenuLateral aberto={menu} aoFechar={() => setMenu(false)} aoAbrirInfo={(s) => setInfo(s)} />
      <ModalContactos aberto={contactos} aoFechar={() => setContactos(false)} />
      <ModalClasse aberto={classes} aoFechar={() => setClasses(false)} destaque={perfil.classe} />
      <ModalInfo slug={info} aoFechar={() => setInfo(null)} />
    </div>
  );
}

export default function PaginaDashboard() {
  return (
    <RotaProtegida>
      <Painel />
    </RotaProtegida>
  );
}
