'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRight,
  faBookOpen,
  faSliders,
  faChartLine,
  faFilePdf,
  faGraduationCap,
  faChalkboardUser,
  faHeadset,
  faEnvelope,
  faLock,
  faEye,
  faEyeSlash,
  faChevronDown,
  faChevronUp,
  faCircleCheck,
  faCircleExclamation,
  faUserPlus,
  faKey,
} from '@fortawesome/free-solid-svg-icons';
import Logo from '@/components/Logo';
import IconeGoogle from '@/components/IconeGoogle';
import ModalContactos from '@/components/ModalContactos';
import { BotaoTema } from '@/components/TemaContext';
import { useAuth } from '@/context/AuthContext';
import { mensagemErroAuth, obterAuth, provedorGoogle } from '@/lib/firebase';
import { validarEmail } from '@/lib/sanitizacao';
import { SITE } from '@/data/site';
import { CLASSES, primeiroNome } from '@/lib/util';

export default function PaginaInicial() {
  const router = useRouter();
  const { carregando, utilizador, perfil, recarregarPerfil } = useAuth();
  const autenticado = Boolean(!carregando && utilizador && perfil);

  const [segundos, setSegundos] = useState(3);
  const [contactos, setContactos] = useState(false);
  const [exibirMais, setExibirMais] = useState(false);

  // Estado do formulário de entrada integrado na página inicial
  const [modoRecuperar, setModoRecuperar] = useState(false);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  // Redireccionamento automático em 3 segundos quando já estiver autenticado
  useEffect(() => {
    if (!autenticado) return;
    setSegundos(3);
    const intervalo = setInterval(() => {
      setSegundos((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    const destino = setTimeout(() => {
      router.replace('/dashboard/');
    }, 3000);
    return () => {
      clearInterval(intervalo);
      clearTimeout(destino);
    };
  }, [autenticado, router]);

  async function concluirEntrada() {
    const p = await recarregarPerfil();
    router.replace(p ? '/dashboard/' : '/criar-conta/?etapa=perfil');
  }

  async function entrarGoogle() {
    setErro(null);
    setSucesso(null);
    setOcupado(true);
    try {
      await signInWithPopup(obterAuth(), provedorGoogle());
      await concluirEntrada();
    } catch (e) {
      setErro(mensagemErroAuth((e as { code?: string }).code));
      setOcupado(false);
    }
  }

  async function entrarEmail(ev: FormEvent) {
    ev.preventDefault();
    setErro(null);
    setSucesso(null);
    const eMail = validarEmail(email);
    if (eMail) {
      setErro(eMail);
      return;
    }
    if (!senha) {
      setErro('Por favor, introduza a sua senha para entrar.');
      return;
    }
    setOcupado(true);
    try {
      await signInWithEmailAndPassword(obterAuth(), email.trim().toLowerCase(), senha);
      await concluirEntrada();
    } catch (e) {
      setErro(mensagemErroAuth((e as { code?: string }).code));
      setOcupado(false);
    }
  }

  async function enviarRecuperacao(ev: FormEvent) {
    ev.preventDefault();
    setErro(null);
    setSucesso(null);
    const eMail = validarEmail(email);
    if (eMail) {
      setErro('Introduza um endereço de email válido para receber o link de recuperação.');
      return;
    }
    setOcupado(true);
    try {
      await sendPasswordResetEmail(obterAuth(), email.trim().toLowerCase());
    } catch {
      /* resposta neutra por segurança */
    } finally {
      setOcupado(false);
    }
    setSucesso('Se existir uma conta associada a este email, enviámos as instruções de recuperação para a sua caixa de entrada.');
  }

  return (
    <div className="landing">
      {/* Cabeçalho azul curvo moderno */}
      <div className="header-curvo-wrap header-curvo-wrap--home">
        <header className="landing__topo container">
          <Logo href="/" claro />
          <nav className="landing__topo-accoes" aria-label="Navegação inicial">
            <BotaoTema variante="topo" />
            <Link href="/sobre/" className="btn btn--topo-suave btn--sm">
              Sobre
            </Link>
            <button type="button" className="btn btn--topo-suave btn--sm" onClick={() => setContactos(true)}>
              <FontAwesomeIcon icon={faHeadset} /> <span>Contactos</span>
            </button>
          </nav>
        </header>

        <div className="home-banner container">
          <span className="pub-badge">
            <FontAwesomeIcon icon={faGraduationCap} /> {SITE.subtitulo} · 7ª à 12ª Classe
          </span>
          <h1>Aprender hoje, transformar o amanhã!</h1>
          <p>
            Manual digital gratuito de TIC alinhado ao Programa Oficial INDE/MEC de Moçambique para estudantes e professores.
          </p>
        </div>

        <svg className="header-curvo-svg" viewBox="0 0 1440 36" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,0 C360,36 1080,36 1440,0 L1440,36 L0,36 Z" fill="var(--bg)" />
        </svg>
      </div>

      {/* Centro Principal: Login & Criação de Conta */}
      <main className="container home-centro">
        {autenticado && perfil ? (
          <section className="home-redirect-card" aria-live="polite">
            <div className="loader-anel" aria-hidden="true" />
            <h2>Bem-vindo de volta, {primeiroNome(perfil.nome)}!</h2>
            <p>
              A sua sessão está activa. A redireccionar para o painel em <strong>{segundos}s</strong>…
            </p>
            <Link href="/dashboard/" className="btn btn--primario">
              Entrar no painel agora <FontAwesomeIcon icon={faArrowRight} />
            </Link>
          </section>
        ) : (
          <section className="home-auth-grid">
            {/* Cartão de Login / Recuperação */}
            <div className="home-auth-card">
              {ocupado && (
                <div className="auth-loader-overlay" role="status" aria-live="polite">
                  <div className="loader-anel" />
                  <strong>{modoRecuperar ? 'A enviar instruções…' : 'A autenticar a sua conta…'}</strong>
                  <small>Por favor, aguarde um instante.</small>
                </div>
              )}

              {!modoRecuperar ? (
                <>
                  <div className="home-auth-card__topo">
                    <h2>Entrar na plataforma</h2>
                    <p>Aceda com a sua Conta Google ou com email e senha.</p>
                  </div>

                  <button
                    type="button"
                    className="btn btn--google btn--bloco"
                    onClick={entrarGoogle}
                    disabled={ocupado}
                  >
                    <IconeGoogle tamanho={18} /> Continuar com Google
                  </button>

                  <div className="separador">ou entre com email</div>

                  <form className="form form--compacto" onSubmit={entrarEmail} noValidate>
                    <div className="campo">
                      <label htmlFor="home-email">Email</label>
                      <div className="input-wrap">
                        <FontAwesomeIcon icon={faEnvelope} className="input-icone" />
                        <input
                          id="home-email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          placeholder="seu.email@exemplo.com"
                          maxLength={190}
                          value={email}
                          onChange={(e) => setEmail(e.target.value.replace(/\s/g, ''))}
                        />
                      </div>
                    </div>

                    <div className="campo">
                      <div className="campo__linha-topo">
                        <label htmlFor="home-senha">Senha</label>
                        <button
                          type="button"
                          className="link-inline"
                          onClick={() => {
                            setErro(null);
                            setSucesso(null);
                            setModoRecuperar(true);
                          }}
                        >
                          Esqueci a senha
                        </button>
                      </div>
                      <div className="input-wrap">
                        <FontAwesomeIcon icon={faLock} className="input-icone" />
                        <input
                          id="home-senha"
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

                  <div className="home-auth-card__rodape">
                    <span>Ainda não tem conta?</span>
                    <Link href="/criar-conta/" className="btn btn--contorno btn--bloco">
                      <FontAwesomeIcon icon={faUserPlus} /> Criar conta grátis
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <div className="home-auth-card__topo">
                    <h2>
                      <FontAwesomeIcon icon={faKey} /> Recuperar senha
                    </h2>
                    <p>Indique o email da sua conta para receber um link de redefinição.</p>
                  </div>

                  <form className="form form--compacto" onSubmit={enviarRecuperacao} noValidate>
                    <div className="campo">
                      <label htmlFor="rec-email">Email da conta</label>
                      <div className="input-wrap">
                        <FontAwesomeIcon icon={faEnvelope} className="input-icone" />
                        <input
                          id="rec-email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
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
                    {sucesso && (
                      <p className="alerta-inline alerta-inline--ok" role="status">
                        <FontAwesomeIcon icon={faCircleCheck} /> <span>{sucesso}</span>
                      </p>
                    )}

                    <button type="submit" className="btn btn--primario btn--bloco" disabled={ocupado}>
                      Enviar link de recuperação
                    </button>
                    <button
                      type="button"
                      className="btn btn--fantasma btn--bloco btn--sm"
                      onClick={() => {
                        setErro(null);
                        setSucesso(null);
                        setModoRecuperar(false);
                      }}
                    >
                      Voltar ao login
                    </button>
                  </form>
                </>
              )}
            </div>

            {/* Resumo curto e SEO-friendly + botão "Exibir mais" */}
            <aside className="home-resumo-card">
              <h3>Tudo o que precisa para dominar TIC</h3>
              <p className="home-resumo-card__intro">
                Estude conteúdos estruturados da <strong>7ª à 12ª Classe</strong>, faça exercícios com correcção
                imediata na escala de <strong>0 a 20 valores</strong> e acompanhe o seu progresso real.
              </p>

              <div className="home-metricas">
                <div>
                  <strong>6 Classes</strong>
                  <span>7ª à 12ª</span>
                </div>
                <div>
                  <strong>183 Subtemas</strong>
                  <span>Programa oficial</span>
                </div>
                <div>
                  <strong>0–20 Valores</strong>
                  <span>Avaliação real</span>
                </div>
              </div>

              <ul className="home-destaques">
                <li>
                  <FontAwesomeIcon icon={faSliders} /> Filtros inteligentes por Classe, Unidade, Tema e Subtema
                </li>
                <li>
                  <FontAwesomeIcon icon={faBookOpen} /> Conteúdos detalhados e modo &ldquo;Ver apenas resumo&rdquo;
                </li>
                <li>
                  <FontAwesomeIcon icon={faChartLine} /> Registo de progresso, notas 0–20 e caderno de Meus Erros
                </li>
                <li>
                  <FontAwesomeIcon icon={faFilePdf} /> Download de apontamentos em PDF para Estudantes e Professores
                </li>
              </ul>

              <p className="home-autoria-nota">
                Idealizado por <strong>{SITE.autor}</strong> — {SITE.autorCargo}.
              </p>

              <button
                type="button"
                className="btn btn--contorno btn--sm btn--bloco"
                onClick={() => setExibirMais((v) => !v)}
                aria-expanded={exibirMais}
              >
                {exibirMais ? (
                  <>
                    Exibir menos <FontAwesomeIcon icon={faChevronUp} />
                  </>
                ) : (
                  <>
                    Exibir mais informações <FontAwesomeIcon icon={faChevronDown} />
                  </>
                )}
              </button>
            </aside>
          </section>
        )}

        {/* Conteúdo expandido (oculto visualmente até clicar em "Exibir mais", mantendo semântica limpa para SEO) */}
        <section className={`home-extra${exibirMais ? ' aberto' : ''}`} aria-hidden={!exibirMais}>
          <div className="home-extra__grid">
            <article className="pub-card">
              <span className="pub-card__icone">
                <FontAwesomeIcon icon={faGraduationCap} />
              </span>
              <h3>Para Estudantes</h3>
              <p>
                Prepare-se para testes e exames no telemóvel ou computador com conteúdos claros, resumos rápidos,
                apontamentos em PDF para estudar offline, exercícios oficiais (0–20) e revisão em Meus Erros.
              </p>
            </article>
            <article className="pub-card">
              <span className="pub-card__icone">
                <FontAwesomeIcon icon={faChalkboardUser} />
              </span>
              <h3>Para Professores</h3>
              <p>
                Aceda a objectivos no infinitivo, sugestões metodológicas e gere apontamentos em PDF organizados com o
                cabeçalho oficial do TIC-APRENDE para planificar e apoiar as suas aulas.
              </p>
            </article>
          </div>

          <div className="home-extra__classes">
            <h3>Classes abrangidas pelo Programa Oficial INDE/MEC</h3>
            <div className="faixa-classes">
              {CLASSES.map((c) => (
                <Link key={c} href="/criar-conta/" className="chip-classe">
                  <strong>{c}ª Classe</strong>
                  <small>{c <= 9 ? '1º Ciclo' : '2º Ciclo'}</small>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="landing__rodape">
        <div className="container landing__rodape-inner">
          <nav className="landing__rodape-links" aria-label="Links institucionais">
            <Link href="/sobre/">Sobre</Link>
            <Link href="/termos/">Termos e Privacidade</Link>
            <button type="button" onClick={() => setContactos(true)}>
              Contactos
            </button>
          </nav>
          <p>
            © {new Date().getFullYear()} {SITE.nome} · {SITE.slogan} · Todos os direitos reservados.
          </p>
          <p className="landing__autoria">
            Criado por <strong>{SITE.autor}</strong> — {SITE.autorCargo}
          </p>
        </div>
      </footer>

      <ModalContactos aberto={contactos} aoFechar={() => setContactos(false)} />
    </div>
  );
}
