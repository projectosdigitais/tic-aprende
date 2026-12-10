import Link from 'next/link';
import Logo from '@/components/Logo';

export default function NaoEncontrado() {
  return (
    <div className="auth">
      <div className="auth__topo">
        <Logo />
      </div>
      <main className="cartao" style={{ textAlign: 'center' }}>
        <p className="resultado__nota" style={{ color: 'var(--tijolo)' }}>404</p>
        <h1 className="cartao__titulo">Página não encontrada</h1>
        <p className="cartao__sub">O endereço pode estar errado ou a página foi removida.</p>
        <Link href="/" className="botao">
          Voltar ao início
        </Link>
      </main>
    </div>
  );
}
