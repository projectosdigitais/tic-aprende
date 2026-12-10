import Link from 'next/link';
import Logo from '@/components/Logo';

export default function NaoEncontrado() {
  return (
    <div className="auth-layout">
      <header className="auth-topo">
        <Logo />
      </header>
      <main className="auth-card" style={{ textAlign: 'center' }}>
        <p style={{ fontSize: '3.2rem', fontWeight: 800, color: 'var(--primaria)', lineHeight: 1 }}>404</p>
        <h1 className="auth-card__titulo" style={{ marginTop: '0.6rem' }}>Página não encontrada</h1>
        <p className="auth-card__sub">O endereço pode estar incorrecto ou ter sido movido.</p>
        <Link href="/" className="btn btn--primario">
          Voltar ao início
        </Link>
      </main>
    </div>
  );
}
