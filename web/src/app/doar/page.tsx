'use client';

import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHeart,
  faCopy,
  faCheck,
  faMobileScreenButton,
  faServer,
  faBookOpen,
  faGraduationCap,
  faClock,
} from '@fortawesome/free-solid-svg-icons';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import { DOACAO, SITE } from '@/data/site';
import { linkContacto } from '@/lib/util';

function ConteudoDoar() {
  const [copiado, setCopiado] = useState<string | null>(null);

  async function copiar(chave: string, valor: string) {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiado(chave);
      setTimeout(() => setCopiado(null), 2200);
    } catch {
      /* fallback silencioso */
    }
  }

  const linkWa = linkContacto('whatsapp', DOACAO.emola.numero);

  return (
    <AppShell titulo="Apoiar o Projecto" subtitulo="Ajude a manter o TIC-APRENDE gratuito para todos" voltarPara="/dashboard/">
      <section className="doar-hero">
        <span className="doar-hero__icone">
          <FontAwesomeIcon icon={faHeart} />
        </span>
        <h2>O seu apoio transforma a educação digital em Moçambique</h2>
        <p>
          O <strong>{SITE.nome}</strong> é mantido com dedicação para garantir que qualquer estudante ou professor da{' '}
          <strong>7ª à 12ª Classe</strong> tenha acesso livre a um manual digital completo, exercícios corrigidos e
          biblioteca de TIC — sem barreiras financeiras.
        </p>
        <p className="doar-hero__nota">
          Qualquer contribuição, por mais pequena que seja, faz uma diferença real para manter esta iniciativa viva,
          rápida e sempre actualizada.
        </p>
      </section>

      <section className="doar-canais">
        <h3 className="sec-titulo-menor">Canais de contribuição directa</h3>
        <div className="doar-grelha">
          {/* e-Mola */}
          <article className="card-canal card-canal--emola">
            <div className="card-canal__topo">
              <span className="card-canal__icone">
                <FontAwesomeIcon icon={faMobileScreenButton} />
              </span>
              <div>
                <span className="badge badge--azul">Activo</span>
                <h4>{DOACAO.emola.nome}</h4>
              </div>
            </div>
            <div className="card-canal__numero">
              <strong>{DOACAO.emola.numero}</strong>
              <small>Titular: {DOACAO.emola.titular}</small>
            </div>
            <button
              type="button"
              className="btn btn--primario btn--sm btn--bloco"
              onClick={() => copiar('emola', DOACAO.emola.numero)}
            >
              <FontAwesomeIcon icon={copiado === 'emola' ? faCheck : faCopy} />{' '}
              {copiado === 'emola' ? 'Número copiado!' : 'Copiar número e-Mola'}
            </button>
          </article>

          {/* M-Pesa */}
          <article className="card-canal card-canal--mpesa">
            <div className="card-canal__topo">
              <span className="card-canal__icone">
                <FontAwesomeIcon icon={faMobileScreenButton} />
              </span>
              <div>
                <span className="badge badge--neutro">
                  <FontAwesomeIcon icon={faClock} /> {DOACAO.mpesa.disponivel ? 'Activo' : 'Em breve'}
                </span>
                <h4>{DOACAO.mpesa.nome}</h4>
              </div>
            </div>
            {DOACAO.mpesa.disponivel && DOACAO.mpesa.numero ? (
              <>
                <div className="card-canal__numero">
                  <strong>{DOACAO.mpesa.numero}</strong>
                  <small>Titular: {DOACAO.mpesa.titular}</small>
                </div>
                <button
                  type="button"
                  className="btn btn--primario btn--sm btn--bloco"
                  onClick={() => copiar('mpesa', DOACAO.mpesa.numero)}
                >
                  <FontAwesomeIcon icon={copiado === 'mpesa' ? faCheck : faCopy} />{' '}
                  {copiado === 'mpesa' ? 'Número copiado!' : 'Copiar número M-Pesa'}
                </button>
              </>
            ) : (
              <div className="card-canal__breve">
                <p>Número M-Pesa a ser adicionado brevemente. Enquanto isso, pode apoiar pelo e-Mola ou falar connosco no WhatsApp.</p>
                {linkWa && (
                  <a href={linkWa} target="_blank" rel="noopener noreferrer" className="btn btn--contorno btn--sm btn--bloco">
                    <FontAwesomeIcon icon={faWhatsapp} /> Falar no WhatsApp
                  </a>
                )}
              </div>
            )}
          </article>
        </div>
      </section>

      <section className="doar-impacto">
        <h3 className="sec-titulo-menor">Onde é aplicada a sua contribuição</h3>
        <div className="doar-pilares">
          <div className="doar-pilar">
            <FontAwesomeIcon icon={faServer} />
            <div>
              <strong>Infraestrutura e servidores</strong>
              <small>Manter o site, os bancos de dados e a biblioteca sempre rápidos e online 24h.</small>
            </div>
          </div>
          <div className="doar-pilar">
            <FontAwesomeIcon icon={faBookOpen} />
            <div>
              <strong>Mais conteúdos e manuais</strong>
              <small>Expandir exercícios, resumos, guias práticos e livros digitais na Biblioteca.</small>
            </div>
          </div>
          <div className="doar-pilar">
            <FontAwesomeIcon icon={faGraduationCap} />
            <div>
              <strong>Acesso gratuito para estudantes</strong>
              <small>Ajudar milhares de alunos sem manual físico a estudar melhor para testes e exames.</small>
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

export default function PaginaDoar() {
  return (
    <RotaProtegida>
      <ConteudoDoar />
    </RotaProtegida>
  );
}
