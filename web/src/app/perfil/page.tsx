'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUserPen,
  faRightFromBracket,
  faCheck,
  faPhone,
  faSchool,
  faEnvelope,
  faGraduationCap,
  faChalkboardUser,
  faShieldHalved,
  faSpinner,
  faCamera,
  faTrash,
  faChartLine,
  faTriangleExclamation,
  faTrophy,
  faLock,
  faFilePdf,
} from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import AvatarUtilizador from '@/components/AvatarUtilizador';
import { useAuth } from '@/context/AuthContext';
import { apiAuth, ErroApi } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import {
  limparCelular,
  sanitizarInputVivo,
  sanitizarTexto,
  validarCelular,
  validarEscola,
  validarNome,
} from '@/lib/sanitizacao';
import {
  CLASSES,
  formatarNota20,
  guardarFotoLocal,
  nomeClasse,
  obterFotoLocal,
  removerFotoLocal,
} from '@/lib/util';
import type { ErroGuardado, Perfil, RespostaProgresso } from '@/lib/tipos';

function comprimirImagemParaLocal(ficheiro: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error('Não foi possível ler a imagem seleccionada.'));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('O ficheiro seleccionado não é uma imagem válida.'));
      img.onload = () => {
        const lado = 256;
        const canvas = document.createElement('canvas');
        canvas.width = lado;
        canvas.height = lado;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Navegador sem suporte de imagem.'));

        // Recorte central quadrado para manter o rosto bem enquadrado
        const min = Math.min(img.width, img.height);
        const sx = (img.width - min) / 2;
        const sy = (img.height - min) / 2;
        ctx.drawImage(img, sx, sy, min, min, 0, 0, lado, lado);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(leitor.result);
    };
    leitor.readAsDataURL(ficheiro);
  });
}

function VerPerfil() {
  const router = useRouter();
  const { utilizador, perfil, definirPerfil, sair } = useAuth();
  const { dados: progresso } = useApi<RespostaProgresso>('/progresso', 'auth');
  const { dados: errosDados } = useApi<{ erros: ErroGuardado[] }>('/meus-erros', 'auth');

  const inputFotoRef = useRef<HTMLInputElement | null>(null);
  const [temFotoLocal, setTemFotoLocal] = useState(false);
  const [editar, setEditar] = useState(false);
  const [form, setForm] = useState({
    nome: perfil?.nome ?? '',
    celular: perfil?.celular ?? '',
    classe: String(perfil?.classe ?? ''),
    escola: perfil?.escola ?? '',
  });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    setTemFotoLocal(Boolean(obterFotoLocal(utilizador?.uid)));
  }, [utilizador?.uid]);

  if (!perfil) return null;
  const ehProfessor = perfil.nivel === 'professor';
  const resumo = progresso?.resumo;
  const totalErros = errosDados?.erros.length ?? 0;

  async function escolherFoto(ev: ChangeEvent<HTMLInputElement>) {
    const ficheiro = ev.target.files?.[0];
    ev.target.value = '';
    if (!ficheiro || !utilizador?.uid) return;
    setMensagem(null);

    if (!ficheiro.type.startsWith('image/')) {
      setMensagem({ tipo: 'erro', texto: 'Por favor, escolha um ficheiro de imagem (JPG, PNG ou WebP).' });
      return;
    }
    if (ficheiro.size > 8 * 1024 * 1024) {
      setMensagem({ tipo: 'erro', texto: 'A imagem é demasiado grande (máximo 8 MB).' });
      return;
    }

    try {
      const dataUrl = await comprimirImagemParaLocal(ficheiro);
      const ok = guardarFotoLocal(utilizador.uid, dataUrl);
      if (ok) {
        setTemFotoLocal(true);
        setMensagem({
          tipo: 'ok',
          texto: 'Foto actualizada! Guardada exclusivamente neste dispositivo (não é enviada para a nuvem).',
        });
      } else {
        setMensagem({ tipo: 'erro', texto: 'Não foi possível guardar a foto na memória local do navegador.' });
      }
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: e instanceof Error ? e.message : 'Erro ao processar a foto.' });
    }
  }

  function apagarFoto() {
    if (!utilizador?.uid) return;
    removerFotoLocal(utilizador.uid);
    setTemFotoLocal(false);
    setMensagem({ tipo: 'ok', texto: 'Foto local removida com sucesso.' });
  }

  async function guardar(ev: FormEvent) {
    ev.preventDefault();
    setMensagem(null);
    const e: Record<string, string> = {};
    const eNome = validarNome(form.nome);
    const eCel = validarCelular(form.celular);
    const eEsc = validarEscola(form.escola);
    if (eNome) e.nome = eNome;
    if (eCel) e.celular = eCel;
    if (eEsc) e.escola = eEsc;
    setErros(e);
    if (Object.keys(e).length > 0) return;

    setOcupado(true);
    try {
      const { perfil: p } = await apiAuth<{ perfil: Perfil }>('/perfil', {
        metodo: 'PATCH',
        corpo: {
          nome: sanitizarTexto(form.nome, 80),
          celular: limparCelular(form.celular),
          classe: Number(form.classe),
          escola: sanitizarTexto(form.escola, 120),
        },
      });
      definirPerfil(p);
      setEditar(false);
      setMensagem({ tipo: 'ok', texto: 'Os seus dados foram actualizados com sucesso.' });
    } catch (err) {
      if (err instanceof ErroApi && err.campos) setErros(err.campos);
      setMensagem({ tipo: 'erro', texto: err instanceof ErroApi ? err.message : 'Não foi possível guardar.' });
    } finally {
      setOcupado(false);
    }
  }

  async function terminarSessao() {
    await sair();
    router.replace('/');
  }

  return (
    <AppShell titulo="Meu Perfil" subtitulo="Identidade, estatísticas e preferências" voltarPara="/dashboard/">
      {/* Cabeçalho rico com foto guardada localmente */}
      <section className="perfil-hero">
        <div className="perfil-foto-wrap">
          <AvatarUtilizador uid={utilizador?.uid} nome={perfil.nome} tamanho="lg" />
          <button
            type="button"
            className="perfil-foto-btn"
            onClick={() => inputFotoRef.current?.click()}
            title="Alterar foto local"
            aria-label="Escolher foto de perfil"
          >
            <FontAwesomeIcon icon={faCamera} />
          </button>
          <input
            ref={inputFotoRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={escolherFoto}
          />
        </div>

        <div className="perfil-hero__info">
          <h2>{perfil.nome}</h2>
          <div className="perfil-badges">
            <span className="badge badge--azul">
              <FontAwesomeIcon icon={ehProfessor ? faChalkboardUser : faGraduationCap} />{' '}
              {ehProfessor ? 'Professor' : 'Estudante'}
            </span>
            <span className="badge badge--neutro">{nomeClasse(perfil.classe)}</span>
            {ehProfessor && (
              <span className="badge badge--suave">
                <FontAwesomeIcon icon={faFilePdf} /> Exportação PDF activa
              </span>
            )}
          </div>
          <div className="perfil-foto-accoes">
            <button type="button" className="link-inline" onClick={() => inputFotoRef.current?.click()}>
              {temFotoLocal ? 'Trocar foto' : 'Adicionar foto'}
            </button>
            {temFotoLocal && (
              <>
                <span>·</span>
                <button type="button" className="link-inline link-inline--perigo" onClick={apagarFoto}>
                  <FontAwesomeIcon icon={faTrash} /> Remover
                </button>
              </>
            )}
            <span className="perfil-priv-nota">
              <FontAwesomeIcon icon={faLock} /> Salva apenas neste dispositivo
            </span>
          </div>
        </div>
      </section>

      {/* Resumo académico rico */}
      <section className="perfil-metricas">
        <Link href="/progresso/" className="perfil-metrica">
          <FontAwesomeIcon icon={faTrophy} className="perfil-metrica__ic" />
          <strong>{resumo && resumo.totalSessoes > 0 ? `${formatarNota20(resumo.mediaNota20)} / 20` : '—'}</strong>
          <small>Média global</small>
        </Link>
        <Link href="/progresso/" className="perfil-metrica">
          <FontAwesomeIcon icon={faChartLine} className="perfil-metrica__ic" />
          <strong>{resumo ? `${resumo.mediaPercentagem}%` : '0%'}</strong>
          <small>{resumo?.totalSessoes ?? 0} sessões</small>
        </Link>
        <Link href="/meus-erros/" className="perfil-metrica">
          <FontAwesomeIcon icon={faTriangleExclamation} className="perfil-metrica__ic perfil-metrica__ic--alerta" />
          <strong>{totalErros}</strong>
          <small>Meus Erros</small>
        </Link>
      </section>

      {mensagem && (
        <p className={`alerta-inline${mensagem.tipo === 'ok' ? ' alerta-inline--ok' : ''}`} role="status">
          {mensagem.texto}
        </p>
      )}

      {!editar ? (
        <div className="perfil-card">
          <dl className="perfil-dados">
            <div>
              <dt>
                <FontAwesomeIcon icon={faPhone} /> Celular
              </dt>
              <dd>{perfil.celular}</dd>
            </div>
            <div>
              <dt>
                <FontAwesomeIcon icon={faGraduationCap} /> {ehProfessor ? 'Classe que lecciona' : 'Classe'}
              </dt>
              <dd>{nomeClasse(perfil.classe)}</dd>
            </div>
            <div>
              <dt>
                <FontAwesomeIcon icon={faSchool} /> Escola
              </dt>
              <dd>{perfil.escola}</dd>
            </div>
            <div>
              <dt>
                <FontAwesomeIcon icon={faEnvelope} /> Email
              </dt>
              <dd>{perfil.email ?? '—'}</dd>
            </div>
            <div>
              <dt>
                <FontAwesomeIcon icon={faShieldHalved} /> Autenticação
              </dt>
              <dd>{perfil.provedor === 'google.com' ? 'Conta Google' : 'Email e Senha'}</dd>
            </div>
          </dl>

          <div className="linha-accoes">
            <button type="button" className="btn btn--primario btn--sm" onClick={() => setEditar(true)}>
              <FontAwesomeIcon icon={faUserPen} /> Editar dados
            </button>
            <button type="button" className="btn btn--fantasma-perigo btn--sm" onClick={terminarSessao}>
              <FontAwesomeIcon icon={faRightFromBracket} /> Terminar sessão
            </button>
          </div>
        </div>
      ) : (
        <form className="perfil-card form form--compacto" onSubmit={guardar} noValidate>
          <div className={`campo${erros.nome ? ' campo--erro' : ''}`}>
            <label htmlFor="nome">Nome completo</label>
            <input
              id="nome"
              maxLength={80}
              value={form.nome}
              onChange={(e) => setForm((f) => ({ ...f, nome: sanitizarInputVivo(e.target.value, 80) }))}
            />
            {erros.nome && <span className="campo__erro">{erros.nome}</span>}
          </div>

          <div className={`campo${erros.celular ? ' campo--erro' : ''}`}>
            <label htmlFor="celular">Número de celular</label>
            <input
              id="celular"
              type="tel"
              maxLength={16}
              value={form.celular}
              onChange={(e) => setForm((f) => ({ ...f, celular: limparCelular(e.target.value) }))}
            />
            {erros.celular && <span className="campo__erro">{erros.celular}</span>}
          </div>

          <div className="campo">
            <label htmlFor="classe">{ehProfessor ? 'Classe que lecciona' : 'Classe'}</label>
            <select
              id="classe"
              value={form.classe}
              onChange={(e) => setForm((f) => ({ ...f, classe: e.target.value }))}
            >
              {CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c}ª Classe
                </option>
              ))}
            </select>
          </div>

          <div className={`campo${erros.escola ? ' campo--erro' : ''}`}>
            <label htmlFor="escola">Escola</label>
            <input
              id="escola"
              maxLength={120}
              value={form.escola}
              onChange={(e) => setForm((f) => ({ ...f, escola: sanitizarInputVivo(e.target.value, 120) }))}
            />
            {erros.escola && <span className="campo__erro">{erros.escola}</span>}
          </div>

          <p className="campo__ajuda">Por segurança, o nível (Estudante/Professor) é definido no registo da conta.</p>

          <div className="linha-accoes">
            <button type="button" className="btn btn--contorno btn--sm" onClick={() => setEditar(false)} disabled={ocupado}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--primario btn--sm" disabled={ocupado}>
              {ocupado ? (
                <>
                  <FontAwesomeIcon icon={faSpinner} spin /> A guardar…
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faCheck} /> Guardar alterações
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </AppShell>
  );
}

export default function PaginaPerfil() {
  return (
    <RotaProtegida>
      <VerPerfil />
    </RotaProtegida>
  );
}
