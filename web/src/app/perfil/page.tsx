'use client';

import { useState, type FormEvent, type InputHTMLAttributes } from 'react';
import { useRouter } from 'next/navigation';
import RotaProtegida from '@/components/RotaProtegida';
import Estrutura from '@/components/Estrutura';
import { useAuth } from '@/context/AuthContext';
import { api, ErroApi } from '@/lib/api';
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
    setOcupado(true);
    setErros({});
    setMensagem(null);
    try {
      const { perfil: p } = await api<{ perfil: Perfil }>('/perfil', {
        metodo: 'PATCH',
        corpo: {
          nome: form.nome.trim(),
          celular: form.celular.replace(/[\s().-]/g, ''),
          classe: Number(form.classe),
          escola: form.escola.trim(),
        },
      });
      definirPerfil(p);
      setEditar(false);
      setMensagem({ tipo: 'ok', texto: 'Perfil actualizado.' });
    } catch (e) {
      if (e instanceof ErroApi && e.campos) setErros(e.campos);
      setMensagem({ tipo: 'erro', texto: e instanceof ErroApi ? e.message : 'Não foi possível guardar.' });
    } finally {
      setOcupado(false);
    }
  }

  async function terminarSessao() {
    await sair();
    router.replace('/');
  }

  const campo = (k: keyof typeof form, rotulo: string, extra: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={`campo${erros[k] ? ' campo--erro' : ''}`}>
      <label htmlFor={k}>{rotulo}</label>
      <input id={k} value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} {...extra} />
      {erros[k] && <span className="campo__erro">{erros[k]}</span>}
    </div>
  );

  return (
    <Estrutura titulo="Perfil" voltarPara="/dashboard/">
      <section className="cartao-perfil">
        <span className="avatar" aria-hidden>
          {perfil.nome.trim().charAt(0).toUpperCase()}
        </span>
        <div>
          <h2>{perfil.nome}</h2>
          <span className="etiqueta">{ehProfessor ? 'Professor' : 'Estudante'}</span>
        </div>
      </section>

      {mensagem && (
        <p className={`alerta${mensagem.tipo === 'ok' ? ' alerta--ok' : ''}`} role="status" style={{ marginBottom: '1rem' }}>
          {mensagem.texto}
        </p>
      )}

      {!editar ? (
        <>
          <dl className="dados">
            <div><dt>Celular</dt><dd>{perfil.celular}</dd></div>
            <div><dt>{ehProfessor ? 'Classe que lecciona' : 'Classe'}</dt><dd>{nomeClasse(perfil.classe)}</dd></div>
            <div><dt>Escola</dt><dd>{perfil.escola}</dd></div>
            <div><dt>Email</dt><dd>{perfil.email ?? '—'}</dd></div>
            <div><dt>Entrada</dt><dd>{perfil.provedor === 'google.com' ? 'Conta Google' : 'Email e senha'}</dd></div>
          </dl>
          <div className="formulario">
            <button type="button" className="botao botao--papel botao--bloco" onClick={() => setEditar(true)}>
              Editar dados
            </button>
            <button type="button" className="botao botao--contorno botao--bloco" onClick={terminarSessao}>
              Terminar sessão
            </button>
          </div>
        </>
      ) : (
        <form className="formulario" onSubmit={guardar} noValidate>
          {campo('nome', 'Nome completo', { maxLength: 80, autoComplete: 'name' })}
          {campo('celular', 'Número de celular', { maxLength: 20, type: 'tel', inputMode: 'tel' })}
          <div className={`campo${erros.classe ? ' campo--erro' : ''}`}>
            <label htmlFor="classe">{ehProfessor ? 'Classe que lecciona' : 'Classe'}</label>
            <select id="classe" value={form.classe} onChange={(e) => setForm((f) => ({ ...f, classe: e.target.value }))}>
              {CLASSES.map((c) => (
                <option key={c} value={c}>{c}ª Classe</option>
              ))}
            </select>
          </div>
          {campo('escola', 'Escola', { maxLength: 120 })}
          <p className="campo__ajuda">O nível (Estudante/Professor) não pode ser alterado. Contacte o suporte se necessário.</p>
          <div className="linha-botoes">
            <button type="button" className="botao botao--contorno" onClick={() => setEditar(false)} disabled={ocupado}>
              Cancelar
            </button>
            <button type="submit" className="botao" disabled={ocupado}>
              {ocupado ? 'A guardar…' : 'Guardar'}
            </button>
          </div>
        </form>
      )}
    </Estrutura>
  );
}

export default function PaginaPerfil() {
  return (
    <RotaProtegida>
      <VerPerfil />
    </RotaProtegida>
  );
}
