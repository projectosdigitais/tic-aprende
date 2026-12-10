'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import Logo from '@/components/Logo';
import ModalInfo from '@/components/ModalInfo';
import { IconeGoogle } from '@/components/Icones';
import { Carregador } from '@/components/Estados';
import { useAuth } from '@/context/AuthContext';
import { api, ErroApi } from '@/lib/api';
import { mensagemErroAuth, obterAuth, provedorGoogle } from '@/lib/firebase';
import { CLASSES } from '@/lib/util';
import type { Nivel, Perfil } from '@/lib/tipos';

type Dados = { nome: string; celular: string; nivel: Nivel | ''; classe: string; escola: string };
type Erros = Partial<Record<keyof Dados | 'email' | 'senha' | 'confirmar' | 'termos', string>>;
type Metodo = 'google' | 'email';

const NOME_VALIDO = /^[\p{L}\p{M}' .-]+$/u;

function validarDados(d: Dados): Erros {
  const e: Erros = {};
  const nome = d.nome.trim().replace(/\s+/g, ' ');
  if (nome.length < 3) e.nome = 'Escreva o seu nome completo.';
  else if (nome.length > 80 || !NOME_VALIDO.test(nome)) e.nome = 'Use apenas letras e espaços.';
  if (!/^\+?[0-9]{9,15}$/.test(d.celular.replace(/[\s().-]/g, ''))) e.celular = 'Número inválido. Ex.: +258 84 123 4567';
  if (!d.nivel) e.nivel = 'Escolha Estudante ou Professor.';
  if (!d.classe) e.classe = d.nivel === 'professor' ? 'Escolha a classe que lecciona.' : 'Escolha a sua classe.';
  const escola = d.escola.trim();
  if (escola.length < 2 || escola.length > 120) e.escola = 'Indique o nome da escola.';
  return e;
}

function FormularioCriarConta() {
  const router = useRouter();
  const { carregando, utilizador, perfil, definirPerfil, recarregarPerfil } = useAuth();

  const [pronto, setPronto] = useState(false);
  const [etapa, setEtapa] = useState<1 | 2>(1);
  const [dados, setDados] = useState<Dados>({ nome: '', celular: '', nivel: '', classe: '', escola: '' });
  const [metodo, setMetodo] = useState<Metodo>('google');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [aceito, setAceito] = useState(false);
  const [verTermos, setVerTermos] = useState(false);
  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  // Já autenticado sem perfil (ex.: entrou com Google) → só falta completar os dados
  const completarPerfil = Boolean(utilizador && !perfil);

  useEffect(() => {
    if (!carregando) setPronto(true);
  }, [carregando]);

  useEffect(() => {
    if (pronto && utilizador && perfil) router.replace('/dashboard/');
  }, [pronto, utilizador, perfil, router]);

  useEffect(() => {
    if (utilizador?.displayName) {
      setDados((d) => (d.nome ? d : { ...d, nome: utilizador.displayName ?? '' }));
    }
  }, [utilizador]);

  const alterar = <K extends keyof Dados>(k: K, v: Dados[K]) => {
    setDados((d) => ({ ...d, [k]: v }));
    setErros((e) => ({ ...e, [k]: undefined }));
  };

  function avancar(ev: FormEvent) {
    ev.preventDefault();
    const e = validarDados(dados);
    setErros(e);
    if (Object.keys(e).length) return;
    if (completarPerfil) void concluir();
    else setEtapa(2);
  }

  async function guardarPerfil() {
    const corpo = {
      nome: dados.nome.trim().replace(/\s+/g, ' '),
      celular: dados.celular.replace(/[\s().-]/g, ''),
      nivel: dados.nivel,
      classe: Number(dados.classe),
      escola: dados.escola.trim(),
    };
    try {
      const { perfil: p } = await api<{ perfil: Perfil }>('/perfil', { metodo: 'POST', corpo });
      definirPerfil(p);
    } catch (e) {
      if (e instanceof ErroApi && e.estado === 409) {
        await recarregarPerfil();
      } else if (e instanceof ErroApi && e.campos) {
        setErros(e.campos as Erros);
        setEtapa(1);
        throw new Error(e.message);
      } else {
        throw e;
      }
    }
    router.replace('/dashboard/');
  }

  async function concluir(ev?: FormEvent) {
    ev?.preventDefault();
    setErroGeral(null);

    if (!completarPerfil) {
      const e: Erros = {};
      if (!aceito) e.termos = 'É necessário aceitar os termos de uso.';
      if (metodo === 'email') {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) e.email = 'Email inválido.';
        if (senha.length < 8 || !/[A-Za-z]/.test(senha) || !/\d/.test(senha))
          e.senha = 'Mínimo 8 caracteres, com letras e números.';
        if (confirmar !== senha) e.confirmar = 'As senhas não coincidem.';
      }
      setErros(e);
      if (Object.keys(e).length) return;
    }

    setOcupado(true);
    try {
      if (!completarPerfil) {
        const auth = obterAuth();
        if (metodo === 'google') await signInWithPopup(auth, provedorGoogle());
        else await createUserWithEmailAndPassword(auth, email.trim(), senha);
      }
      await guardarPerfil();
    } catch (e) {
      const codigo = (e as { code?: string }).code;
      const msg = codigo?.startsWith('auth/')
        ? mensagemErroAuth(codigo)
        : e instanceof Error
          ? e.message
          : 'Não foi possível criar a conta.';
      if (msg) setErroGeral(msg);
      setOcupado(false);
    }
  }

  if (!pronto) {
    return (
      <div className="ecra-centro">
        <Carregador />
      </div>
    );
  }

  const ehProfessor = dados.nivel === 'professor';

  return (
    <div className="auth">
      <div className="auth__topo">
        <Logo />
        {!completarPerfil && (
          <Link href="/entrar/" className="ligacao">
            Já tenho conta
          </Link>
        )}
      </div>

      <main className="cartao">
        <div className="etapas" aria-hidden>
          <span className="feita" />
          <span className={etapa === 2 || completarPerfil ? 'feita' : ''} />
        </div>

        {etapa === 1 || completarPerfil ? (
          <>
            <h1 className="cartao__titulo">{completarPerfil ? 'Complete o seu perfil' : 'Criar conta'}</h1>
            <p className="cartao__sub">
              {completarPerfil ? 'Só faltam alguns dados para começar.' : 'Passo 1 de 2 · Os seus dados'}
            </p>

            <form className="formulario" onSubmit={avancar} noValidate>
              <div className={`campo${erros.nome ? ' campo--erro' : ''}`}>
                <label htmlFor="nome">Nome completo</label>
                <input id="nome" autoComplete="name" maxLength={80} value={dados.nome} onChange={(e) => alterar('nome', e.target.value)} />
                {erros.nome && <span className="campo__erro">{erros.nome}</span>}
              </div>

              <div className={`campo${erros.celular ? ' campo--erro' : ''}`}>
                <label htmlFor="celular">Número de celular</label>
                <input
                  id="celular"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+258 84 123 4567"
                  maxLength={20}
                  value={dados.celular}
                  onChange={(e) => alterar('celular', e.target.value)}
                />
                {erros.celular && <span className="campo__erro">{erros.celular}</span>}
              </div>

              <fieldset className={`campo${erros.nivel ? ' campo--erro' : ''}`} style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="rotulo" style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.35rem' }}>
                  Nível
                </legend>
                <div className="segmentado">
                  <label>
                    <input type="radio" name="nivel" value="estudante" checked={dados.nivel === 'estudante'} onChange={() => alterar('nivel', 'estudante')} />
                    Estudante
                    <small>Quero aprender</small>
                  </label>
                  <label>
                    <input type="radio" name="nivel" value="professor" checked={dados.nivel === 'professor'} onChange={() => alterar('nivel', 'professor')} />
                    Professor
                    <small>Quero ensinar</small>
                  </label>
                </div>
                {erros.nivel && <span className="campo__erro">{erros.nivel}</span>}
              </fieldset>

              {dados.nivel && (
                <>
                  <div className={`campo${erros.classe ? ' campo--erro' : ''}`}>
                    <label htmlFor="classe">{ehProfessor ? 'Classe que lecciona' : 'Classe'}</label>
                    <select id="classe" value={dados.classe} onChange={(e) => alterar('classe', e.target.value)}>
                      <option value="">Seleccione…</option>
                      {CLASSES.map((c) => (
                        <option key={c} value={c}>
                          {c}ª Classe
                        </option>
                      ))}
                    </select>
                    {erros.classe && <span className="campo__erro">{erros.classe}</span>}
                  </div>

                  <div className={`campo${erros.escola ? ' campo--erro' : ''}`}>
                    <label htmlFor="escola">{ehProfessor ? 'Escola onde lecciona' : 'Escola'}</label>
                    <input
                      id="escola"
                      autoComplete="organization"
                      maxLength={120}
                      placeholder="Ex.: Escola Secundária Josina Machel"
                      value={dados.escola}
                      onChange={(e) => alterar('escola', e.target.value)}
                    />
                    {erros.escola && <span className="campo__erro">{erros.escola}</span>}
                  </div>
                </>
              )}

              {erroGeral && <p className="alerta" role="alert">{erroGeral}</p>}

              <button type="submit" className="botao botao--bloco" disabled={ocupado}>
                {completarPerfil ? (ocupado ? 'A guardar…' : 'Concluir e entrar') : 'Continuar'}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="cartao__titulo">Como quer entrar?</h1>
            <p className="cartao__sub">Passo 2 de 2 · Tipo de autenticação</p>

            <form className="formulario" onSubmit={concluir} noValidate>
              <div className="segmentado" role="radiogroup" aria-label="Tipo de autenticação">
                <label>
                  <input type="radio" name="metodo" checked={metodo === 'google'} onChange={() => setMetodo('google')} />
                  Conta Google
                  <small>Mais rápido</small>
                </label>
                <label>
                  <input type="radio" name="metodo" checked={metodo === 'email'} onChange={() => setMetodo('email')} />
                  Email e senha
                  <small>Sem conta Google</small>
                </label>
              </div>

              {metodo === 'email' && (
                <>
                  <div className={`campo${erros.email ? ' campo--erro' : ''}`}>
                    <label htmlFor="email">Email</label>
                    <input id="email" type="email" inputMode="email" autoComplete="email" maxLength={190} value={email} onChange={(e) => setEmail(e.target.value)} />
                    {erros.email && <span className="campo__erro">{erros.email}</span>}
                  </div>
                  <div className={`campo${erros.senha ? ' campo--erro' : ''}`}>
                    <label htmlFor="senha">Senha</label>
                    <input id="senha" type="password" autoComplete="new-password" maxLength={128} value={senha} onChange={(e) => setSenha(e.target.value)} />
                    <span className="campo__ajuda">Mínimo 8 caracteres, com letras e números.</span>
                    {erros.senha && <span className="campo__erro">{erros.senha}</span>}
                  </div>
                  <div className={`campo${erros.confirmar ? ' campo--erro' : ''}`}>
                    <label htmlFor="confirmar">Confirmar senha</label>
                    <input id="confirmar" type="password" autoComplete="new-password" maxLength={128} value={confirmar} onChange={(e) => setConfirmar(e.target.value)} />
                    {erros.confirmar && <span className="campo__erro">{erros.confirmar}</span>}
                  </div>
                </>
              )}

              <label className="caixa-verificacao">
                <input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} />
                <span>
                  Li e aceito os{' '}
                  <button type="button" className="ligacao" onClick={() => setVerTermos(true)}>
                    Termos de uso
                  </button>
                  .
                </span>
              </label>
              {erros.termos && <span className="campo__erro">{erros.termos}</span>}

              {erroGeral && <p className="alerta" role="alert">{erroGeral}</p>}

              <div className="linha-botoes">
                <button type="button" className="botao botao--contorno" onClick={() => setEtapa(1)} disabled={ocupado}>
                  Voltar
                </button>
                <button type="submit" className={`botao${metodo === 'google' ? ' botao-google' : ''}`} disabled={ocupado}>
                  {ocupado ? 'A criar…' : metodo === 'google' ? (<><IconeGoogle /> Criar com Google</>) : 'Criar conta'}
                </button>
              </div>
            </form>
          </>
        )}
      </main>
      <ModalInfo slug={verTermos ? 'termos' : null} aoFechar={() => setVerTermos(false)} />
    </div>
  );
}

export default function PaginaCriarConta() {
  return (
    <Suspense
      fallback={
        <div className="ecra-centro">
          <Carregador />
        </div>
      }
    >
      <FormularioCriarConta />
    </Suspense>
  );
}
