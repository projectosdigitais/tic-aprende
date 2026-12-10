'use client';

import { useState } from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';
import ModalInfo, { type SlugInfo } from '@/components/ModalInfo';
import { IconeSeta } from '@/components/Icones';
import { useAuth } from '@/context/AuthContext';
import { useConfig, texto } from '@/lib/useConfig';
import { CLASSES } from '@/lib/util';

export default function PaginaInicial() {
  const config = useConfig();
  const { utilizador, perfil } = useAuth();
  const [info, setInfo] = useState<SlugInfo | null>(null);
  const autenticado = Boolean(utilizador && perfil);

  const accaoPrincipal = autenticado ? (
    <Link href="/dashboard/" className="botao botao--mostarda">
      Ir para o meu painel <IconeSeta />
    </Link>
  ) : (
    <Link href="/criar-conta/" className="botao botao--mostarda">
      Criar conta grátis <IconeSeta />
    </Link>
  );

  return (
    <div className="inicio">
      <header className="inicio__topo">
        <Logo />
        {!autenticado && (
          <Link href="/entrar/" className="botao botao--papel botao--pequeno">
            Entrar
          </Link>
        )}
      </header>

      <section className="heroi">
        <div>
          <span className="heroi__selo">{texto(config, 'subtitulo', 'Manual Digital de TIC')}</span>
          <h1>{texto(config, 'inicio_titulo', 'O manual de TIC que cabe no teu bolso.')}</h1>
          <p className="heroi__texto">
            {texto(
              config,
              'inicio_texto',
              'Lições organizadas da 7ª à 12ª Classe, exercícios com correcção imediata e uma biblioteca digital, para estudantes que querem aprender e professores que querem ensinar melhor.'
            )}
          </p>
          <div className="heroi__accoes">
            {accaoPrincipal}
            {!autenticado && (
              <span className="texto-cinza">
                Já tens conta?{' '}
                <Link href="/entrar/" className="ligacao">
                  Entrar
                </Link>
              </span>
            )}
          </div>
        </div>

        <div className="quadro" aria-hidden>
          <p className="quadro__titulo">Hoje na aula de TIC</p>
          <div className="quadro__linha"><b>01</b> O que são as TIC</div>
          <div className="quadro__linha"><b>02</b> Ficheiros e pastas</div>
          <div className="quadro__linha"><b>03</b> Fórmulas: =SOMA(A1:A10)</div>
          <div className="quadro__linha"><b>04</b> HTML: a minha primeira página</div>
          <span className="quadro__giz" />
        </div>
      </section>

      <div className="faixa">
        <section className="seccao">
          <div className="seccao__cabeca">
            <span>§1</span>
            <h2>Feito para quem aprende e para quem ensina</h2>
          </div>
          <div className="publicos">
            <article className="publico">
              <span className="dificuldade dificuldade--facil">Estudantes</span>
              <h3>Estuda ao teu ritmo</h3>
              <ul>
                <li>Lições curtas, por classe e por unidade</li>
                <li>Exercícios com correcção e explicação</li>
                <li>Biblioteca com os teus livros de TIC</li>
              </ul>
            </article>
            <article className="publico publico--prof">
              <span className="dificuldade dificuldade--medio">Professores</span>
              <h3>Prepara aulas com apoio</h3>
              <ul>
                <li>Conteúdos organizados segundo as classes</li>
                <li>Exercícios prontos para usar na sala</li>
                <li>Materiais de consulta num só lugar</li>
              </ul>
            </article>
          </div>
        </section>
      </div>

      <section className="seccao">
        <div className="seccao__cabeca">
          <span>§2</span>
          <h2>Como funciona</h2>
        </div>
        <ol className="passos">
          <li>
            <strong>Cria a tua conta</strong>
            Com Google ou email e senha. Indica se és estudante ou professor.
          </li>
          <li>
            <strong>Escolhe a classe</strong>
            Da 7ª à 12ª Classe, com unidades e lições organizadas.
          </li>
          <li>
            <strong>Pratica e cria</strong>
            Resolve exercícios, consulta livros e acompanha a tua evolução.
          </li>
        </ol>
      </section>

      <section className="seccao">
        <div className="seccao__cabeca">
          <span>§3</span>
          <h2>Classes disponíveis</h2>
        </div>
        <div className="fitas-classes">
          {CLASSES.map((c) => (
            <span key={c} className="fita">
              {c}ª Classe
            </span>
          ))}
        </div>
      </section>

      <section className="chamada-final">
        <h2>{texto(config, 'slogan', 'Aprende a praticar e criar com TIC')}</h2>
        {accaoPrincipal}
      </section>

      <footer className="rodape">
        <nav>
          <button type="button" onClick={() => setInfo('sobre')}>Sobre</button>
          <button type="button" onClick={() => setInfo('termos')}>Termos de uso</button>
          <button type="button" onClick={() => setInfo('doar')}>Doar</button>
        </nav>
        <p>© {new Date().getFullYear()} TIC-APRENDE · Manual Digital de TIC</p>
      </footer>

      <ModalInfo slug={info} aoFechar={() => setInfo(null)} />
    </div>
  );
}
