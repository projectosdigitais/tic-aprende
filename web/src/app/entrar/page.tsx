'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEnvelope, faLock, faEye, faEyeSlash, faSpinner } from '@fortawesome/free-solid-svg-icons';
import { faGoogle } from '@fortawesome/free-brands-svg-icons';
import Logo from '@/components/Logo';
import { useAuth } from '@/context/AuthContext';
import { mensagemErroAuth, obterAuth, provedorGoogle } from '@/lib/firebase';
import { validarEmail } from '@/lib/sanitizacao';

export default function PaginaEntrar() {
  const router = useRouter();
  const { carregando, utilizador, perfil, recarregarPerfil } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [tentativas, setTentativas] = useState(0);

  useEffect(() => {
    if (carregando || ocupado || !utilizador) return;
    router.replace(perfil ? '/dashboard/' : '/criar-conta/?etapa=perfil');
  }, [carregando, ocupado, utilizador, perfil, router]);

  async function depoisDeEntrar() {
    const p = await recarregarPerfil();
    router.replace(p ? '/dashboard/' : '/criar-conta/?etapa=perfil');
  }

  async function entrarComGoogle() {
    setErro(null);
    setOcupado(true);
    try {
      await signInWithPopup(obterAuth(), provedorGoogle());
      await depoisDeEntrar();
    } catch (e) {
      setErro(mensagemErroAuth((e as { code?: string }).code));
      setOcupado(false);
    }
  }

  async function entrarComEmail(ev: FormEvent) {
    ev.preventDefault();
    setErro(null);
    setInfo(null);
    if (tentativas >= 5) {
      setErro('Muitas tentativas falhadas. Aguarde um momento ou recupere a sua senha.');
      return;
    }
    const errEmail = validarEmail(email);
    if (errEmail) {
      setErro(errEmail);
      return;
    }
    if (!senha) {
      setErro('Introduza a sua senha.');
      return;
    }
    setOcupado(true);
    try {
      await signInWithEmailAndPassword(obterAuth(), email.trim().toLowerCase(), senha);
      await depoisDeEntrar();
    } catch (e) {
      setTentativas((t) => t + 1);
      setErro(mensagemErroAuth((e as { code?: string }).code));
      setOcupado(false);
    }
  }

  async function recuperarSenha() {
    setErro(null);
    setInfo(null);
    const errEmail = validarEmail(email);
    if (errEmail) {
      setErro('Escreva o seu email no campo acima para receber o link de recuperação.');
      return;
    }
    try {
      await sendPasswordResetEmail(obterAuth(), email.trim().toLowerCase());
    } catch {
      /* resposta neutra anti-enumeração de contas */
    }
    setInfo('Se existir uma conta associada a este email, enviámos instruções para redefinir a senha.');
  }

  return (
    <div className="auth-layout">
      <header className="auth-topo">
        <Logo />
        <Link href="/criar-conta/" className="btn btn--fantasma btn--sm">
          Criar conta
        </Link>
      </header>

      <main className="auth-card">
        <h1 className="auth-card__titulo">Bem-vindo de volta</h1>
        <p className="auth-card__sub">Acede à tua conta para continuar a estudar e praticar.</p>

        <div className="form">
          <button type="button" className="btn btn--google btn--bloco btn--lg" onClick={entrarComGoogle} disabled={ocupado}>
            <FontAwesomeIcon icon={faGoogle} /> Continuar com Google
          </button>

          <div className="separador">ou entrar com email</div>

          <form className="form" onSubmit={entrarComEmail} noValidate>
            <div className="campo">
              <label htmlFor="email">Email</label>
              <div className="input-wrap">
                <FontAwesomeIcon icon={faEnvelope} className="input-icone" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="seu.email@exemplo.com"
                  maxLength={190}
                  value={email}
                  onChange={(e) => setEmail(e.target.value.replace(/\s/g, ''))}
                />
              </div>
            </div>

            <div className="campo">
              <div className="campo__linha-topo">
                <label htmlFor="senha">Senha</label>
                <button type="button" className="link-inline" onClick={recuperarSenha}>
                  Esqueci a senha
                </button>
              </div>
              <div className="input-wrap">
                <FontAwesomeIcon icon={faLock} className="input-icone" />
                <input
                  id="senha"
                  type={verSenha ? 'text' : 'password'}
                  autoComplete="current-password"
                  maxLength={128}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
                <button
                  type="button"
                  className="input-olho"
                  onClick={() => setVerSenha((v) => !v)}
                  aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  <FontAwesomeIcon icon={verSenha ? faEyeSlash : faEye} />
                </button>
              </div>
            </div>

            {erro && <p className="alerta-inline" role="alert">{erro}</p>}
            {info && <p className="alerta-inline alerta-inline--ok" role="status">{info}</p>}

            <button type="submit" className="btn btn--primario btn--bloco btn--lg" disabled={ocupado}>
              {ocupado ? (
                <>
                  <FontAwesomeIcon icon={faSpinner} spin /> A entrar…
                </>
              ) : (
                'Entrar'
              )}
            </button>
          </form>
        </div>
      </main>

      <p className="auth-rodape">
        Ainda não tem conta?{' '}
        <Link href="/criar-conta/" className="link-inline">
          Criar conta grátis
        </Link>
      </p>
    </div>
  );
}
