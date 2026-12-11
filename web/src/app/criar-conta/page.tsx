'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUser,
  faPhone,
  faSchool,
  faGraduationCap,
  faChalkboardUser,
  faEnvelope,
  faLock,
  faEye,
  faEyeSlash,
  faCheckCircle,
  faCircleExclamation,
  faArrowRight,
  faArrowLeft,
} from '@fortawesome/free-solid-svg-icons';
import Logo from '@/components/Logo';
import IconeGoogle from '@/components/IconeGoogle';
import { SkeletonLista } from '@/components/Estados';
import { useAuth } from '@/context/AuthContext';
import { apiAuth, ErroApi } from '@/lib/api';
import { mensagemErroAuth, obterAuth, provedorGoogle } from '@/lib/firebase';
import {
  sanitizarInputVivo,
  sanitizarTexto,
  limparCelular,
  validarNome,
  validarCelular,
  validarEscola,
  validarEmail,
  avaliarForcaSenha,
} from '@/lib/sanitizacao';
import { CLASSES } from '@/lib/util';
import type { Nivel, Perfil } from '@/lib/tipos';

type Dados = { nome: string; celular: string; nivel: Nivel | ''; classe: string; escola: string };
type Erros = Partial<Record<keyof Dados | 'email' | 'senha' | 'confirmar' | 'termos', string>>;
type Metodo = 'google' | 'email';

function FormularioCriarConta() {
  const router = useRouter();
  const { carregando, utilizador, perfil, definirPerfil, recarregarPerfil } = useAuth();

  const [etapa, setEtapa] = useState<1 | 2>(1);
  const [dados, setDados] = useState<Dados>({ nome: '', celular: '', nivel: '', classe: '', escola: '' });
  const [tocados, setTocados] = useState<Record<string, boolean>>({});
  const [metodo, setMetodo] = useState<Metodo>('google');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [aceito, setAceito] = useState(false);
  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const completarPerfil = Boolean(utilizador && !perfil);
  const forca = avaliarForcaSenha(senha);

  useEffect(() => {
    if (!carregando && utilizador && perfil) router.replace('/dashboard/');
  }, [carregando, utilizador, perfil, router]);

  useEffect(() => {
    if (utilizador?.displayName) {
      setDados((d) => (d.nome ? d : { ...d, nome: sanitizarTexto(utilizador.displayName ?? '', 80) }));
    }
  }, [utilizador]);

  function validarCampo(campo: keyof Dados, valor: string): string | undefined {
    if (campo === 'nome') return validarNome(valor) ?? undefined;
    if (campo === 'celular') return validarCelular(valor) ?? undefined;
    if (campo === 'nivel') return valor ? undefined : 'Escolha Estudante ou Professor.';
    if (campo === 'classe')
      return valor
        ? undefined
        : dados.nivel === 'professor'
          ? 'Seleccione a classe que lecciona.'
          : 'Seleccione a sua classe.';
    if (campo === 'escola') return validarEscola(valor) ?? undefined;
    return undefined;
  }

  function alterar<K extends keyof Dados>(k: K, valorBruto: Dados[K]) {
    const valor =
      k === 'celular'
        ? (limparCelular(String(valorBruto)) as Dados[K])
        : k === 'nome' || k === 'escola'
          ? (sanitizarInputVivo(String(valorBruto), k === 'nome' ? 80 : 120) as Dados[K])
          : valorBruto;
    setDados((d) => ({ ...d, [k]: valor }));
    if (tocados[k] || erros[k]) {
      setErros((e) => ({ ...e, [k]: validarCampo(k, String(valor)) }));
    }
  }

  function aoSairCampo(k: keyof Dados) {
    setTocados((t) => ({ ...t, [k]: true }));
    setErros((e) => ({ ...e, [k]: validarCampo(k, String(dados[k])) }));
  }

  function avancar(ev: FormEvent) {
    ev.preventDefault();
    setErroGeral(null);
    const novosErros: Erros = {
      nome: validarCampo('nome', dados.nome),
      celular: validarCampo('celular', dados.celular),
      nivel: validarCampo('nivel', dados.nivel),
      classe: validarCampo('classe', dados.classe),
      escola: validarCampo('escola', dados.escola),
    };
    const limpos = Object.fromEntries(Object.entries(novosErros).filter(([, v]) => Boolean(v))) as Erros;
    setTocados({ nome: true, celular: true, nivel: true, classe: true, escola: true });
    setErros(limpos);
    if (Object.keys(limpos).length > 0) return;

    if (completarPerfil) void concluir();
    else setEtapa(2);
  }

  async function guardarPerfil() {
    const corpo = {
      nome: sanitizarTexto(dados.nome, 80),
      celular: limparCelular(dados.celular),
      nivel: dados.nivel,
      classe: Number(dados.classe),
      escola: sanitizarTexto(dados.escola, 120),
    };
    try {
      const { perfil: p } = await apiAuth<{ perfil: Perfil }>('/perfil', { metodo: 'POST', corpo });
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
      if (!aceito) e.termos = 'É necessário aceitar os Termos de Uso e Privacidade para criar conta.';
      if (metodo === 'email') {
        const errEmail = validarEmail(email);
        if (errEmail) e.email = errEmail;
        if (!forca.valido) e.senha = 'A senha deve ter pelo menos 8 caracteres, com letras e números.';
        if (confirmar !== senha) e.confirmar = 'As senhas introduzidas não coincidem.';
      }
      setErros(e);
      if (Object.keys(e).length > 0) return;
    }

    setOcupado(true);
    try {
      if (!completarPerfil) {
        const auth = obterAuth();
        if (metodo === 'google') await signInWithPopup(auth, provedorGoogle());
        else await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), senha);
      }
      await guardarPerfil();
    } catch (e) {
      const codigo = (e as { code?: string }).code;
      const msg = codigo?.startsWith('auth/')
        ? mensagemErroAuth(codigo)
        : e instanceof Error
          ? e.message
          : 'Não foi possível criar a conta. Tente novamente.';
      if (msg) setErroGeral(msg);
      setOcupado(false);
    }
  }

  const ehProfessor = dados.nivel === 'professor';
  const valido = (k: keyof Dados) => tocados[k] && !erros[k] && Boolean(String(dados[k]).trim());

  return (
    <div className="auth-layout">
      <header className="auth-topo">
        <Logo href="/" />
        {!completarPerfil && (
          <Link href="/entrar/" className="btn btn--contorno btn--sm">
            Já tenho conta
          </Link>
        )}
      </header>

      <main className="auth-card auth-card--rel">
        {ocupado && (
          <div className="auth-loader-overlay" role="status" aria-live="polite">
            <div className="loader-anel" />
            <strong>A preparar a sua conta TIC-APRENDE…</strong>
            <small>A configurar o seu perfil de estudo.</small>
          </div>
        )}

        <div className="passos-indicador" aria-hidden>
          <div className="passo-dot activo">
            <span>1</span> Os teus dados
          </div>
          <div className={`passo-linha${etapa === 2 || completarPerfil ? ' activa' : ''}`} />
          <div className={`passo-dot${etapa === 2 || completarPerfil ? ' activo' : ''}`}>
            <span>2</span> Autenticação
          </div>
        </div>

        {etapa === 1 || completarPerfil ? (
          <>
            <h1 className="auth-card__titulo">{completarPerfil ? 'Complete o seu perfil' : 'Criar conta'}</h1>
            <p className="auth-card__sub">
              {completarPerfil
                ? 'Preencha os seus dados académicos para aceder ao painel.'
                : 'Preencha os seus dados para personalizar o manual digital.'}
            </p>

            <form className="form form--compacto" onSubmit={avancar} noValidate>
              <div className={`campo${erros.nome ? ' campo--erro' : valido('nome') ? ' campo--ok' : ''}`}>
                <label htmlFor="nome">Nome completo</label>
                <div className="input-wrap">
                  <FontAwesomeIcon icon={faUser} className="input-icone" />
                  <input
                    id="nome"
                    autoComplete="name"
                    placeholder="Ex.: Ana Maria Tembe"
                    maxLength={80}
                    value={dados.nome}
                    onChange={(e) => alterar('nome', e.target.value)}
                    onBlur={() => aoSairCampo('nome')}
                  />
                  {valido('nome') && <FontAwesomeIcon icon={faCheckCircle} className="input-status input-status--ok" />}
                </div>
                {erros.nome && (
                  <span className="campo__erro">
                    <FontAwesomeIcon icon={faCircleExclamation} /> {erros.nome}
                  </span>
                )}
              </div>

              <div className={`campo${erros.celular ? ' campo--erro' : valido('celular') ? ' campo--ok' : ''}`}>
                <label htmlFor="celular">Número de celular</label>
                <div className="input-wrap">
                  <FontAwesomeIcon icon={faPhone} className="input-icone" />
                  <input
                    id="celular"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+258841234567"
                    maxLength={16}
                    value={dados.celular}
                    onChange={(e) => alterar('celular', e.target.value)}
                    onBlur={() => aoSairCampo('celular')}
                  />
                  {valido('celular') && <FontAwesomeIcon icon={faCheckCircle} className="input-status input-status--ok" />}
                </div>
                {erros.celular && (
                  <span className="campo__erro">
                    <FontAwesomeIcon icon={faCircleExclamation} /> {erros.celular}
                  </span>
                )}
              </div>

              <fieldset className={`campo${erros.nivel ? ' campo--erro' : ''}`}>
                <legend className="campo__legenda">Nível</legend>
                <div className="escolha-dupla">
                  <label className={`card-opcao${dados.nivel === 'estudante' ? ' activo' : ''}`}>
                    <input
                      type="radio"
                      name="nivel"
                      value="estudante"
                      checked={dados.nivel === 'estudante'}
                      onChange={() => alterar('nivel', 'estudante')}
                    />
                    <FontAwesomeIcon icon={faGraduationCap} className="card-opcao__icone" />
                    <strong>Estudante</strong>
                    <small>Estudar, praticar e baixar PDF</small>
                  </label>
                  <label className={`card-opcao${dados.nivel === 'professor' ? ' activo' : ''}`}>
                    <input
                      type="radio"
                      name="nivel"
                      value="professor"
                      checked={dados.nivel === 'professor'}
                      onChange={() => alterar('nivel', 'professor')}
                    />
                    <FontAwesomeIcon icon={faChalkboardUser} className="card-opcao__icone" />
                    <strong>Professor</strong>
                    <small>Planear aulas e gerar PDF</small>
                  </label>
                </div>
                {erros.nivel && (
                  <span className="campo__erro">
                    <FontAwesomeIcon icon={faCircleExclamation} /> {erros.nivel}
                  </span>
                )}
              </fieldset>

              {dados.nivel && (
                <div className="form-dupla">
                  <div className={`campo${erros.classe ? ' campo--erro' : valido('classe') ? ' campo--ok' : ''}`}>
                    <label htmlFor="classe">{ehProfessor ? 'Classe que lecciona' : 'Classe'}</label>
                    <select
                      id="classe"
                      value={dados.classe}
                      onChange={(e) => alterar('classe', e.target.value)}
                      onBlur={() => aoSairCampo('classe')}
                    >
                      <option value="">Seleccione…</option>
                      {CLASSES.map((c) => (
                        <option key={c} value={c}>
                          {c}ª Classe
                        </option>
                      ))}
                    </select>
                    {erros.classe && <span className="campo__erro">{erros.classe}</span>}
                  </div>

                  <div className={`campo${erros.escola ? ' campo--erro' : valido('escola') ? ' campo--ok' : ''}`}>
                    <label htmlFor="escola">{ehProfessor ? 'Escola onde lecciona' : 'Escola'}</label>
                    <div className="input-wrap">
                      <FontAwesomeIcon icon={faSchool} className="input-icone" />
                      <input
                        id="escola"
                        autoComplete="organization"
                        placeholder="Nome da escola"
                        maxLength={120}
                        value={dados.escola}
                        onChange={(e) => alterar('escola', e.target.value)}
                        onBlur={() => aoSairCampo('escola')}
                      />
                    </div>
                    {erros.escola && <span className="campo__erro">{erros.escola}</span>}
                  </div>
                </div>
              )}

              {erroGeral && (
                <p className="alerta-inline" role="alert">
                  <FontAwesomeIcon icon={faCircleExclamation} /> <span>{erroGeral}</span>
                </p>
              )}

              <button type="submit" className="btn btn--primario btn--bloco" disabled={ocupado}>
                {completarPerfil ? (
                  'Concluir e entrar'
                ) : (
                  <>
                    Continuar para autenticação <FontAwesomeIcon icon={faArrowRight} />
                  </>
                )}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="auth-card__titulo">Tipo de autenticação</h1>
            <p className="auth-card__sub">Escolha como pretende aceder à sua conta TIC-APRENDE.</p>

            <form className="form form--compacto" onSubmit={concluir} noValidate>
              <div className="escolha-dupla" role="radiogroup" aria-label="Tipo de autenticação">
                <label className={`card-opcao${metodo === 'google' ? ' activo' : ''}`}>
                  <input type="radio" name="metodo" checked={metodo === 'google'} onChange={() => setMetodo('google')} />
                  <span className="card-opcao__google">
                    <IconeGoogle tamanho={24} />
                  </span>
                  <strong>Conta Google</strong>
                  <small>Rápido, sem nova senha</small>
                </label>
                <label className={`card-opcao${metodo === 'email' ? ' activo' : ''}`}>
                  <input type="radio" name="metodo" checked={metodo === 'email'} onChange={() => setMetodo('email')} />
                  <FontAwesomeIcon icon={faEnvelope} className="card-opcao__icone" />
                  <strong>Email e Senha</strong>
                  <small>Qualquer endereço</small>
                </label>
              </div>

              {metodo === 'email' && (
                <>
                  <div className={`campo${erros.email ? ' campo--erro' : ''}`}>
                    <label htmlFor="email">Email</label>
                    <div className="input-wrap">
                      <FontAwesomeIcon icon={faEnvelope} className="input-icone" />
                      <input
                        id="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="seu.email@exemplo.com"
                        maxLength={190}
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value.replace(/\s/g, ''));
                          if (erros.email) setErros((er) => ({ ...er, email: undefined }));
                        }}
                      />
                    </div>
                    {erros.email && <span className="campo__erro">{erros.email}</span>}
                  </div>

                  <div className={`campo${erros.senha ? ' campo--erro' : ''}`}>
                    <label htmlFor="senha">Senha</label>
                    <div className="input-wrap">
                      <FontAwesomeIcon icon={faLock} className="input-icone" />
                      <input
                        id="senha"
                        type={verSenha ? 'text' : 'password'}
                        autoComplete="new-password"
                        maxLength={128}
                        value={senha}
                        onChange={(e) => {
                          setSenha(e.target.value);
                          if (erros.senha) setErros((er) => ({ ...er, senha: undefined }));
                        }}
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
                    {senha.length > 0 && (
                      <div className="forca-senha">
                        <div className="forca-senha__barras">
                          <span className={forca.pontuacao >= 1 ? `n${forca.pontuacao}` : ''} />
                          <span className={forca.pontuacao >= 2 ? `n${forca.pontuacao}` : ''} />
                          <span className={forca.pontuacao >= 3 ? `n${forca.pontuacao}` : ''} />
                        </div>
                        <small>{forca.rotulo} · Mín. 8 caracteres, letras e números</small>
                      </div>
                    )}
                    {erros.senha && <span className="campo__erro">{erros.senha}</span>}
                  </div>

                  <div className={`campo${erros.confirmar ? ' campo--erro' : ''}`}>
                    <label htmlFor="confirmar">Confirmar senha</label>
                    <div className="input-wrap">
                      <FontAwesomeIcon icon={faLock} className="input-icone" />
                      <input
                        id="confirmar"
                        type={verSenha ? 'text' : 'password'}
                        autoComplete="new-password"
                        maxLength={128}
                        value={confirmar}
                        onChange={(e) => {
                          setConfirmar(e.target.value);
                          if (erros.confirmar) setErros((er) => ({ ...er, confirmar: undefined }));
                        }}
                      />
                    </div>
                    {erros.confirmar && <span className="campo__erro">{erros.confirmar}</span>}
                  </div>
                </>
              )}

              <label className="checkbox-termo">
                <input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} />
                <span>
                  Li e aceito os{' '}
                  <Link href="/termos/" target="_blank" rel="noopener noreferrer" className="link-inline">
                    Termos de Uso e Privacidade
                  </Link>
                  .
                </span>
              </label>
              {erros.termos && <span className="campo__erro">{erros.termos}</span>}

              {erroGeral && (
                <p className="alerta-inline" role="alert">
                  <FontAwesomeIcon icon={faCircleExclamation} /> <span>{erroGeral}</span>
                </p>
              )}

              <div className="linha-accoes">
                <button type="button" className="btn btn--contorno" onClick={() => setEtapa(1)} disabled={ocupado}>
                  <FontAwesomeIcon icon={faArrowLeft} /> Voltar
                </button>
                <button
                  type="submit"
                  className={`btn ${metodo === 'google' ? 'btn--google' : 'btn--primario'}`}
                  disabled={ocupado}
                >
                  {metodo === 'google' ? (
                    <>
                      <IconeGoogle tamanho={18} /> Criar com Google
                    </>
                  ) : (
                    'Criar conta'
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </main>
    </div>
  );
}

export default function PaginaCriarConta() {
  return (
    <Suspense fallback={<div className="auth-layout"><SkeletonLista quantidade={2} /></div>}>
      <FormularioCriarConta />
    </Suspense>
  );
}
