'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import Logo from '@/components/Logo';
import { IconeGoogle } from '@/components/Icones';
import { useAuth } from '@/context/AuthContext';
import { mensagemErroAuth, obterAuth, provedorGoogle } from '@/lib/firebase';

export default function PaginaEntrar() {
  const router = useRouter();
  const { carregando, utilizador, perfil, recarregarPerfil } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  // Já autenticado → segue para o destino certo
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
    if (!email.trim() || !senha) {
      setErro('Preencha o email e a senha.');
      return;
    }
    setOcupado(true);
    try {
      await signInWithEmailAndPassword(obterAuth(), email.trim(), senha);
      await depoisDeEntrar();
    } catch (e) {
      setErro(mensagemErroAuth((e as { code?: string }).code));
      setOcupado(false);
    }
  }

  async function recuperarSenha() {
    setErro(null);
    setInfo(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setErro('Escreva o seu email no campo acima para recuperar a senha.');
      return;
    }
    try {
      await sendPasswordResetEmail(obterAuth(), email.trim());
    } catch {
      /* resposta igual para não revelar se o email existe */
    }
    setInfo('Se existir uma conta com este email, receberá instruções para criar uma nova senha.');
  }

  return (
    <div className="auth">
      <div className="auth__topo">
        <Logo />
        <Link href="/criar-conta/" className="ligacao">
          Criar conta
        </Link>
      </div>

      <main className="cartao">
        <h1 className="cartao__titulo">Bem-vindo de volta</h1>
        <p className="cartao__sub">Entre para continuar a estudar.</p>

        <div className="formulario">
          <button type="button" className="botao botao-google botao--bloco" onClick={entrarComGoogle} disabled={ocupado}>
            <IconeGoogle /> Entrar com Google
          </button>

          <div className="separador">ou com email</div>

          <form className="formulario" onSubmit={entrarComEmail} noValidate>
            <div className="campo">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                maxLength={190}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="campo">
              <label htmlFor="senha">Senha</label>
              <input
                id="senha"
                type="password"
                autoComplete="current-password"
                maxLength={128}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
              <button type="button" className="ligacao" style={{ justifySelf: 'end', fontSize: '0.9rem' }} onClick={recuperarSenha}>
                Esqueci a senha
              </button>
            </div>

            {erro && <p className="alerta" role="alert">{erro}</p>}
            {info && <p className="alerta alerta--ok" role="status">{info}</p>}

            <button type="submit" className="botao botao--bloco" disabled={ocupado}>
              {ocupado ? 'A entrar…' : 'Entrar'}
            </button>
          </form>
        </div>
      </main>

      <p className="auth__rodape texto-cinza">
        Ainda não tem conta?{' '}
        <Link href="/criar-conta/" className="ligacao">
          Criar conta
        </Link>
      </p>
    </div>
  );
}
