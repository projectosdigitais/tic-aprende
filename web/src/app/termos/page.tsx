import type { Metadata } from 'next';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFileContract, faArrowLeft, faShieldHalved, faScaleBalanced } from '@fortawesome/free-solid-svg-icons';
import Logo from '@/components/Logo';
import { BotaoTema } from '@/components/TemaContext';
import { SECCOES_TERMOS, SITE } from '@/data/site';

export const metadata: Metadata = {
  title: 'Termos de Uso, Direitos Reservados e Privacidade',
  description:
    'Consulte os Termos de Uso, Direitos Reservados, Política Anti-Cópia e Privacidade da plataforma educativa TIC-APRENDE — Aprender hoje, transformar o amanhã!',
  alternates: { canonical: '/termos/' },
};

export default function PaginaTermos() {
  return (
    <div className="pub-pagina">
      <div className="header-curvo-wrap header-curvo-wrap--pub">
        <header className="pub-topo container">
          <Logo href="/" claro />
          <div className="pub-topo__accoes">
            <BotaoTema variante="topo" />
            <Link href="/" className="btn btn--topo-suave btn--sm">
              <FontAwesomeIcon icon={faArrowLeft} /> Início
            </Link>
            <Link href="/sobre/" className="btn btn--branco btn--sm">
              Sobre nós
            </Link>
          </div>
        </header>
        <div className="pub-hero container">
          <span className="pub-badge">
            <FontAwesomeIcon icon={faShieldHalved} /> Direitos Reservados, Anti-Abuso e Privacidade
          </span>
          <h1>Termos de Uso e Política de Privacidade</h1>
          <p>
            Regras claras, divididas por secções, para proteger a comunidade educativa, evitar abusos ou cópias
            indevidas e assegurar todos os direitos reservados do <strong>{SITE.nome}</strong>.
          </p>
        </div>
        <svg className="header-curvo-svg" viewBox="0 0 1440 36" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,0 C360,36 1080,36 1440,0 L1440,36 L0,36 Z" fill="var(--bg)" />
        </svg>
      </div>

      <main className="container pub-corpo pub-corpo--estreito">
        {/* Aviso resumido em destaque */}
        <section className="pub-card termos-resumo-alerta">
          <div className="termos-resumo-alerta__ic">
            <FontAwesomeIcon icon={faScaleBalanced} />
          </div>
          <div>
            <strong>Compromisso de Protecção e Direitos Reservados</strong>
            <p>
              Todo o conteúdo didáctico, estrutura, marca, logotipo e banco de exercícios do{' '}
              <strong>{SITE.nome}</strong> destinam-se ao <strong>uso educativo gratuito</strong>. É{' '}
              <strong>estritamente proibida a cópia, venda, raspagem automática ou abuso dos servidores</strong>.
              Todos os direitos são reservados ao fundador <strong>{SITE.autor}</strong>.
            </p>
          </div>
        </section>

        <div className="termos-lista">
          {SECCOES_TERMOS.map((sec) => (
            <section key={sec.numero} className="pub-card termos-sec">
              <div className="termos-sec__topo">
                <span className="termos-sec__num">{sec.numero}</span>
                <h2>{sec.titulo}</h2>
              </div>
              {sec.intro && <p>{sec.intro}</p>}
              <ul className="termos-sec__lista termos-sec__lista--rica">
                {sec.pontos.map((p) => (
                  <li key={p.destaque}>
                    <strong>{p.destaque}</strong> {p.texto}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="termos-nota">
          <FontAwesomeIcon icon={faFileContract} />
          <span>
            © {new Date().getFullYear()} {SITE.nome} — {SITE.slogan} · Todos os direitos reservados.
          </span>
        </div>
      </main>

      <footer className="pub-rodape">
        <div className="container pub-rodape__inner">
          <p>
            Criado por <strong>{SITE.autor}</strong> — {SITE.autorCargo}
          </p>
          <nav className="pub-rodape__links">
            <Link href="/">Início</Link>
            <Link href="/sobre/">Sobre</Link>
            <Link href="/termos/">Termos e Privacidade</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
