'use client';

import { useState, type FormEvent } from 'react';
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
  faShieldHalved,
  faSpinner,
} from '@fortawesome/free-solid-svg-icons';
import RotaProtegida from '@/components/RotaProtegida';
import AppShell from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { apiAuth, ErroApi } from '@/lib/api';
import { limparCelular, sanitizarInputVivo, sanitizarTexto, validarCelular, validarEscola, validarNome } from '@/lib/sanitizacao';
import { CLASSES, nomeClasse } from '@/lib/util';
import type { Perfil } from '@/lib/tipos';

function VerPerfil() {
  const router = useRouter();
  const { perfil, definirPerfil, sair } = useAuth();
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

  if (!perfil) return null;
  const ehProfessor = perfil.nivel === 'professor';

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
      setMensagem({ tipo: 'ok', texto: 'Dados actualizados com sucesso.' });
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
    <AppShell titulo="Meu Perfil" subtitulo="Dados pessoais e preferências académicas" voltarPara="/dashboard/">
      <section className="perfil-hero">
        <span className="avatar avatar--lg" aria-hidden>
          {perfil.nome.trim().charAt(0).toUpperCase()}
        </span>
        <div>
          <h2>{perfil.nome}</h2>
          <div className="dash-saudacao__chips">
            <span className="badge badge--verde">{ehProfessor ? 'Professor' : 'Estudante'}</span>
            <span className="badge badge--neutro">{nomeClasse(perfil.classe)}</span>
          </div>
        </div>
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
              <dt><FontAwesomeIcon icon={faPhone} /> Celular</dt>
              <dd>{perfil.celular}</dd>
            </div>
            <div>
              <dt><FontAwesomeIcon icon={faGraduationCap} /> {ehProfessor ? 'Classe que lecciona' : 'Classe'}</dt>
              <dd>{nomeClasse(perfil.classe)}</dd>
            </div>
            <div>
              <dt><FontAwesomeIcon icon={faSchool} /> Escola</dt>
              <dd>{perfil.escola}</dd>
            </div>
            <div>
              <dt><FontAwesomeIcon icon={faEnvelope} /> Email</dt>
              <dd>{perfil.email ?? '—'}</dd>
            </div>
            <div>
              <dt><FontAwesomeIcon icon={faShieldHalved} /> Autenticação</dt>
              <dd>{perfil.provedor === 'google.com' ? 'Conta Google' : 'Email e Senha'}</dd>
            </div>
          </dl>

          <div className="linha-accoes">
            <button type="button" className="btn btn--primario" onClick={() => setEditar(true)}>
              <FontAwesomeIcon icon={faUserPen} /> Editar dados
            </button>
            <button type="button" className="btn btn--fantasma-perigo" onClick={terminarSessao}>
              <FontAwesomeIcon icon={faRightFromBracket} /> Terminar sessão
            </button>
          </div>
        </div>
      ) : (
        <form className="perfil-card form" onSubmit={guardar} noValidate>
          <div className={`campo${erros.nome ? ' campo--erro' : ''}`}>
            <label htmlFor="nome">Nome completo</label>
            <input id="nome" maxLength={80} value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: sanitizarInputVivo(e.target.value, 80) }))} />
            {erros.nome && <span className="campo__erro">{erros.nome}</span>}
          </div>

          <div className={`campo${erros.celular ? ' campo--erro' : ''}`}>
            <label htmlFor="celular">Número de celular</label>
            <input id="celular" type="tel" maxLength={16} value={form.celular} onChange={(e) => setForm((f) => ({ ...f, celular: limparCelular(e.target.value) }))} />
            {erros.celular && <span className="campo__erro">{erros.celular}</span>}
          </div>

          <div className="campo">
            <label htmlFor="classe">{ehProfessor ? 'Classe que lecciona' : 'Classe'}</label>
            <select id="classe" value={form.classe} onChange={(e) => setForm((f) => ({ ...f, classe: e.target.value }))}>
              {CLASSES.map((c) => (
                <option key={c} value={c}>{c}ª Classe</option>
              ))}
            </select>
          </div>

          <div className={`campo${erros.escola ? ' campo--erro' : ''}`}>
            <label htmlFor="escola">Escola</label>
            <input id="escola" maxLength={120} value={form.escola} onChange={(e) => setForm((f) => ({ ...f, escola: sanitizarInputVivo(e.target.value, 120) }))} />
            {erros.escola && <span className="campo__erro">{erros.escola}</span>}
          </div>

          <p className="campo__ajuda">Por segurança, o nível (Estudante/Professor) não pode ser alterado directamente.</p>

          <div className="linha-accoes">
            <button type="button" className="btn btn--contorno" onClick={() => setEditar(false)} disabled={ocupado}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--primario" disabled={ocupado}>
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
