'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEnvelope,
  faLock,
  faEye,
  faEyeSlash,
  faCircleExclamation,
  faCircleCheck,
  faKey,
  faArrowLeft,
  faArrowRight,
} from '@fortawesome/free-solid-svg-icons';
import Logo from '@/components/Logo';
import IconeGoogle from '@/components/IconeGoogle';
import { useAuth } from '@/context/AuthContext';
import { mensagemErroAuth, obterAuth, provedorGoogle } from '@/lib/firebase';
import { validarEmail } from '@/lib/sanitizacao';

export default function PaginaEntrar() {
  const router = useRouter();
  const { carregando, utilizador, perfil, recarregarPerfil } = useAuth();
  const [modoRecuperar, setModoRecuperar] = useState(false);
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
    setInfo(null);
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
      setErro('Efectuou várias tentativas sem sucesso. Aguarde um momento ou use "Esqueci a senha" para recuperar o acesso.');
      return;
    }
    const errEmail = validarEmail(email);
    if (errEmail) {
      setErro(errEmail);
      return;
    }
    if (!senha) {
      setErro('Introduza a sua senha para continuar.');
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

  async function enviarRecuperacao(ev: FormEvent) {
    ev.preventDefault();
    setErro(null);
    setInfo(null);
    const errEmail = validarEmail(email);
    if (errEmail) {
      setErro('Escreva um endereço de email válido para receber o link de redefinição.');
      return;
    }
    setOcupado(true);
    try {
      await sendPasswordResetEmail(obterAuth(), email.trim().toLowerCase());
    } catch {
      /* resposta neutra anti-enumeração de contas */
    } finally {
      setOcupado(false);
    }
    setInfo(
      'Se existir uma conta associada a este email, enviámos um link para redefinir a sua senha. Verifique também a pasta de Spam.'
    );
  }

  return (
    <div className="auth-layout">
      <header className="auth-topo">
        <Logo href="/" />
        <Link href="/criar-conta/" className="btn btn--contorno btn--sm">
          Criar conta
        </Link>
      </header>

      <main className="auth-card auth-card--rel">
        {ocupado && (
          <div className="auth-loader-overlay" role="status" aria-live="polite">
            <div className="loader-anel" />
            <strong>{modoRecuperar ? 'A enviar instruções de recuperação…' : 'A entrar na sua conta…'}</strong>
            <small>Estamos a validar as suas credenciais com segurança.</small>
          </div>
        )}

        {!modoRecuperar ? (
          <>
            <h1 className="auth-card__titulo">Bem-vindo de volta</h1>
            <p className="auth-card__sub">Entre na sua conta para aceder ao manual digital e ao seu progresso.</p>

            <div className="form form--compacto">
              <button
                type="button"
                className="btn btn--google btn--bloco"
                onClick={entrarComGoogle}
                disabled={ocupado}
              >
                <IconeGoogle tamanho={18} /> Continuar com Google
              </button>

              <div className="separador">ou entrar com email e senha</div>

              <form className="form form--compacto" onSubmit={entrarComEmail} noValidate>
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
                    <button
                      type="button"
                      className="link-inline"
                      onClick={() => {
                        setErro(null);
                        setInfo(null);
                        setModoRecuperar(true);
                      }}
                    >
                      Esqueci a senha
                    </button>
                  </div>
                  <div className="input-wrap">
                    <FontAwesomeIcon icon={faLock} className="input-icone" />
                    <input
                      id="senha"
                      type={verSenha ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Introduza a sua senha"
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

                {erro && (
                  <p className="alerta-inline" role="alert">
                    <FontAwesomeIcon icon={faCircleExclamation} /> <span>{erro}</span>
                  </p>
                )}

                <button type="submit" className="btn btn--primario btn--bloco" disabled={ocupado}>
                  Entrar <FontAwesomeIcon icon={faArrowRight} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <>
            <h1 className="auth-card__titulo">
              <FontAwesomeIcon icon={faKey} /> Recuperar senha
            </h1>
            <p className="auth-card__sub">
              Introduza o endereço de email registado na sua conta. Enviaremos um link seguro para escolher uma nova senha.
            </p>

            <form className="form form--compacto" onSubmit={enviarRecuperacao} noValidate>
              <div className="campo">
                <label htmlFor="rec-email">Email da conta</label>
                <div className="input-wrap">
                  <FontAwesomeIcon icon={faEnvelope} className="input-icone" />
                  <input
                    id="rec-email"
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

              {erro && (
                <p className="alerta-inline" role="alert">
                  <FontAwesomeIcon icon={faCircleExclamation} /> <span>{erro}</span>
                </p>
              )}
              {info && (
                <p className="alerta-inline alerta-inline--ok" role="status">
                  <FontAwesomeIcon icon={faCircleCheck} /> <span>{info}</span>
                </p>
              )}

              <button type="submit" className="btn btn--primario btn--bloco" disabled={ocupado}>
                Enviar link de recuperação
              </button>
              <button
                type="button"
                className="btn btn--contorno btn--bloco btn--sm"
                onClick={() => {
                  setErro(null);
                  setInfo(null);
                  setModoRecuperar(false);
                }}
              >
                <FontAwesomeIcon icon={faArrowLeft} /> Voltar ao login
              </button>
            </form>
          </>
        )}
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
