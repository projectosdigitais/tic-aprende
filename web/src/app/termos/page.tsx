import type { Metadata } from 'next';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFileContract, faArrowLeft, faShieldHalved } from '@fortawesome/free-solid-svg-icons';
import Logo from '@/components/Logo';
import { SECCOES_TERMOS, SITE } from '@/data/site';

export const metadata: Metadata = {
  title: 'Termos de Uso e Privacidade',
  description:
    'Consulte os Termos de Uso e a Política de Privacidade da plataforma educativa TIC-APRENDE — Manual Digital de TIC.',
  alternates: { canonical: '/termos/' },
};

export default function PaginaTermos() {
  return (
    <div className="pub-pagina">
      <div className="header-curvo-wrap header-curvo-wrap--pub">
        <header className="pub-topo container">
          <Logo href="/" claro />
          <div className="pub-topo__accoes">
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
            <FontAwesomeIcon icon={faShieldHalved} /> Transparência e Protecção
          </span>
          <h1>Termos de Uso e Política de Privacidade</h1>
          <p>
            Regras claras, organizadas por secções, sobre a utilização educativa do {SITE.nome} e a protecção dos seus dados.
          </p>
        </div>
        <svg className="header-curvo-svg" viewBox="0 0 1440 36" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,0 C360,36 1080,36 1440,0 L1440,36 L0,36 Z" fill="var(--bg)" />
        </svg>
      </div>

      <main className="container pub-corpo pub-corpo--estreito">
        <div className="termos-lista">
          {SECCOES_TERMOS.map((sec) => (
            <section key={sec.numero} className="pub-card termos-sec">
              <div className="termos-sec__topo">
                <span className="termos-sec__num">{sec.numero}</span>
                <h2>{sec.titulo}</h2>
              </div>
              {sec.paragrafos.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              {sec.lista && (
                <ul className="termos-sec__lista">
                  {sec.lista.map((item, j) => (
                    <li key={j}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <div className="termos-nota">
          <FontAwesomeIcon icon={faFileContract} />
          <span>Última actualização: 2026 · {SITE.nome} ({SITE.subtitulo})</span>
        </div>
      </main>

      <footer className="pub-rodape">
        <div className="container pub-rodape__inner">
          <p>© {new Date().getFullYear()} {SITE.nome} · {SITE.subtitulo}</p>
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
