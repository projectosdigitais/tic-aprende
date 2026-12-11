'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCloudArrowUp,
  faFilePdf,
  faPenToSquare,
  faTrash,
  faEye,
  faSpinner,
  faCheck,
  faRotateRight,
  faCircleCheck,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import Modal from '@/components/Modal';
import { Aviso, SkeletonLista, Vazio } from '@/components/Estados';
import { apiBiblioteca, enviarFormBiblioteca, ErroApi, obterPdfBiblioteca } from '@/lib/api';
import { CLASSES } from '@/lib/util';
import type { Livro } from '@/lib/tipos';

interface LivroAdmin extends Livro {
  publicado?: boolean;
  origem?: 'tabela' | 'storage' | 'catalogo';
}

interface RespostaAdminLivros {
  configurado: boolean;
  temUrl: boolean;
  temChave: boolean;
  bucket: string;
  livros: LivroAdmin[];
}

export default function AbaBiblioteca() {
  const [dados, setDados] = useState<RespostaAdminLivros | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  // Novo PDF
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [ficheiro, setFicheiro] = useState<File | null>(null);
  const [novo, setNovo] = useState({
    titulo: '',
    classe: '',
    categoria: 'manual' as 'manual' | 'programa' | 'guia',
    autor: 'TIC-APRENDE',
    descricao: '',
    publicado: true,
  });
  const [aEnviar, setAEnviar] = useState(false);

  // Editar livro
  const [editando, setEditando] = useState<LivroAdmin | null>(null);
  const [formEdit, setFormEdit] = useState({
    titulo: '',
    classe: '',
    categoria: 'manual' as 'manual' | 'programa' | 'guia',
    autor: '',
    descricao: '',
    publicado: true,
  });
  const [aGuardarEdit, setAGuardarEdit] = useState(false);

  // Preview PDF
  const [preview, setPreview] = useState<{ titulo: string; url: string } | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const r = await apiBiblioteca<RespostaAdminLivros>('/admin/livros');
      setDados(r);
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar a biblioteca.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function carregarNovoPdf(ev: FormEvent) {
    ev.preventDefault();
    setErro(null);
    setOkMsg(null);
    if (!ficheiro) {
      setErro('Seleccione um ficheiro PDF antes de publicar.');
      return;
    }
    setAEnviar(true);
    try {
      const fd = new FormData();
      fd.set('titulo', novo.titulo.trim());
      fd.set('classe', novo.classe);
      fd.set('categoria', novo.categoria);
      fd.set('autor', novo.autor.trim());
      fd.set('descricao', novo.descricao.trim());
      fd.set('publicado', String(novo.publicado));
      fd.set('ficheiro', ficheiro);

      await enviarFormBiblioteca('/admin/livros', fd);
      setOkMsg(`PDF "${novo.titulo}" carregado no Supabase com sucesso!`);
      setNovo({ titulo: '', classe: '', categoria: 'manual', autor: 'TIC-APRENDE', descricao: '', publicado: true });
      setFicheiro(null);
      if (fileRef.current) fileRef.current.value = '';
      await carregar();
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível carregar o PDF.');
    } finally {
      setAEnviar(false);
    }
  }

  function abrirEdicao(l: LivroAdmin) {
    setEditando(l);
    setFormEdit({
      titulo: l.titulo,
      classe: l.classe ? String(l.classe) : '',
      categoria: l.categoria,
      autor: l.autor,
      descricao: l.descricao,
      publicado: l.publicado !== false,
    });
  }

  async function guardarEdicao(ev: FormEvent) {
    ev.preventDefault();
    if (!editando) return;
    setAGuardarEdit(true);
    setErro(null);
    try {
      await apiBiblioteca(`/admin/livros/${encodeURIComponent(editando.id)}`, {
        metodo: 'PATCH',
        corpo: {
          titulo: formEdit.titulo.trim(),
          classe: formEdit.classe ? Number(formEdit.classe) : null,
          categoria: formEdit.categoria,
          autor: formEdit.autor.trim(),
          descricao: formEdit.descricao.trim(),
          publicado: formEdit.publicado,
        },
      });
      setEditando(null);
      setOkMsg('Dados do documento actualizados.');
      await carregar();
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível editar o documento.');
    } finally {
      setAGuardarEdit(false);
    }
  }

  async function eliminarLivro(l: LivroAdmin) {
    if (!window.confirm(`Eliminar "${l.titulo}" e o respectivo PDF do Supabase Storage?`)) return;
    setErro(null);
    try {
      const qs = l.caminho ? `?caminho=${encodeURIComponent(l.caminho)}` : '';
      await apiBiblioteca(`/admin/livros/${encodeURIComponent(l.id)}${qs}`, { metodo: 'DELETE' });
      setOkMsg(`"${l.titulo}" eliminado da biblioteca.`);
      await carregar();
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível eliminar o livro.');
    }
  }

  async function abrirPreview(l: LivroAdmin) {
    if (!l.caminho) return;
    setErro(null);
    try {
      const blob = await obterPdfBiblioteca(l.caminho, 'ver');
      const url = URL.createObjectURL(blob);
      setPreview({ titulo: l.titulo, url });
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível abrir o PDF.');
    }
  }

  return (
    <div className="admin-sec">
      {/* Estado da ligação ao Supabase */}
      {dados && (
        <div className={`admin-status-bar ${dados.configurado ? 'ok' : 'aviso-barra'}`}>
          <FontAwesomeIcon icon={dados.configurado ? faCircleCheck : faTriangleExclamation} />
          <div>
            <strong>
              {dados.configurado
                ? `Supabase ligado ao Worker (bucket "${dados.bucket}")`
                : 'Falta definir a URL do projecto Supabase no Worker'}
            </strong>
            <small>
              {dados.configurado
                ? 'As credenciais estão guardadas de forma privada nas variáveis encriptadas do Cloudflare Worker (fora do GitHub).'
                : `Chave secreta: ${dados.temChave ? 'Configurada ✓' : 'Em falta'} · URL do Projecto: ${dados.temUrl ? 'Configurada ✓' : 'Em falta (https://xxxx.supabase.co)'}`}
            </small>
          </div>
          <button type="button" className="btn btn--contorno btn--sm" onClick={() => void carregar()}>
            <FontAwesomeIcon icon={faRotateRight} />
          </button>
        </div>
      )}

      {/* Formulário Carregar Novo PDF */}
      <section className="admin-card">
        <h3 className="admin-card__titulo">
          <FontAwesomeIcon icon={faCloudArrowUp} /> Carregar novo livro ou programa (PDF)
        </h3>
        <form className="form form--compacto" onSubmit={carregarNovoPdf}>
          <div className="admin-form-grid">
            <div className="campo">
              <label htmlFor="bib-titulo">Título do documento *</label>
              <input
                id="bib-titulo"
                required
                minLength={3}
                placeholder="Ex.: Manual de TIC — 8ª Classe"
                value={novo.titulo}
                onChange={(e) => setNovo((n) => ({ ...n, titulo: e.target.value }))}
              />
            </div>
            <div className="campo">
              <label htmlFor="bib-classe">Classe</label>
              <select id="bib-classe" value={novo.classe} onChange={(e) => setNovo((n) => ({ ...n, classe: e.target.value }))}>
                <option value="">Geral (todas as classes)</option>
                {CLASSES.map((c) => (
                  <option key={c} value={c}>{c}ª Classe</option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="bib-cat">Categoria</label>
              <select
                id="bib-cat"
                value={novo.categoria}
                onChange={(e) => setNovo((n) => ({ ...n, categoria: e.target.value as 'manual' | 'programa' | 'guia' }))}
              >
                <option value="manual">Manual</option>
                <option value="programa">Programa de Ensino</option>
                <option value="guia">Guia / Ficha de Apoio</option>
              </select>
            </div>
            <div className="campo">
              <label htmlFor="bib-autor">Autor / Instituição</label>
              <input
                id="bib-autor"
                value={novo.autor}
                onChange={(e) => setNovo((n) => ({ ...n, autor: e.target.value }))}
              />
            </div>
          </div>

          <div className="campo">
            <label htmlFor="bib-desc">Descrição resumida</label>
            <input
              id="bib-desc"
              placeholder="Breve resumo do conteúdo deste PDF…"
              value={novo.descricao}
              onChange={(e) => setNovo((n) => ({ ...n, descricao: e.target.value }))}
            />
          </div>

          <div className="campo">
            <label htmlFor="bib-pdf">Ficheiro PDF (máx. 24 MB) *</label>
            <input
              ref={fileRef}
              id="bib-pdf"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setFicheiro(e.target.files?.[0] ?? null)}
            />
            {ficheiro && (
              <small className="campo__ajuda">
                Seleccionado: <strong>{ficheiro.name}</strong> ({(ficheiro.size / 1024 / 1024).toFixed(2)} MB) — a 1ª
                página será usada automaticamente como capa.
              </small>
            )}
          </div>

          <label className="checkbox-termo">
            <input
              type="checkbox"
              checked={novo.publicado}
              onChange={(e) => setNovo((n) => ({ ...n, publicado: e.target.checked }))}
            />
            <span>Publicar imediatamente para estudantes e professores</span>
          </label>

          <button type="submit" className="btn btn--primario" disabled={aEnviar || !dados?.configurado}>
            {aEnviar ? (
              <>
                <FontAwesomeIcon icon={faSpinner} spin /> A carregar PDF para o Supabase…
              </>
            ) : (
              <>
                <FontAwesomeIcon icon={faCloudArrowUp} /> Publicar PDF na Biblioteca
              </>
            )}
          </button>
        </form>
      </section>

      {okMsg && <p className="alerta-inline alerta-inline--ok">{okMsg}</p>}
      {erro && <Aviso mensagem={erro} aoRepetir={() => void carregar()} />}
      {carregando && <SkeletonLista quantidade={3} />}

      {!carregando && dados && dados.livros.length === 0 && (
        <Vazio
          titulo="Ainda não há PDFs carregados na Biblioteca"
          texto="Use o formulário acima para enviar manuais e programas de TIC directamente para o Supabase."
        />
      )}

      {!carregando && dados && dados.livros.length > 0 && (
        <section className="admin-lista">
          <p className="admin-contador">
            <strong>{dados.livros.length}</strong> documento(s) na Biblioteca
          </p>
          {dados.livros.map((l) => (
            <article key={l.id} className="admin-user-card">
              <div className="admin-user-card__info">
                <div className="admin-user-card__topo">
                  <FontAwesomeIcon icon={faFilePdf} style={{ color: 'var(--primaria)' }} />
                  <strong>{l.titulo}</strong>
                  <span className="badge badge--azul">{l.classe ? `${l.classe}ª Classe` : 'Geral'}</span>
                  <span className="badge badge--neutro">{l.categoria}</span>
                  {l.publicado === false && <span className="badge badge--neutro">Oculto</span>}
                </div>
                <div className="admin-user-card__meta">
                  <span>{l.autor}</span>
                  {l.tamanho_kb && (
                    <>
                      <span>·</span>
                      <span>{l.tamanho_kb >= 1024 ? `${(l.tamanho_kb / 1024).toFixed(1)} MB` : `${l.tamanho_kb} KB`}</span>
                    </>
                  )}
                </div>
                {l.descricao && <small className="admin-user-card__data">{l.descricao}</small>}
              </div>
              <div className="admin-user-card__accoes">
                {l.caminho && (
                  <button type="button" className="btn btn--contorno btn--sm" onClick={() => void abrirPreview(l)}>
                    <FontAwesomeIcon icon={faEye} /> Ver
                  </button>
                )}
                {/^\d+$/.test(l.id) && (
                  <button type="button" className="btn btn--contorno btn--sm" onClick={() => abrirEdicao(l)}>
                    <FontAwesomeIcon icon={faPenToSquare} /> Editar
                  </button>
                )}
                <button type="button" className="btn btn--fantasma-perigo btn--sm" onClick={() => void eliminarLivro(l)}>
                  <FontAwesomeIcon icon={faTrash} />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Modal Editar Livro */}
      <Modal aberto={Boolean(editando)} aoFechar={() => setEditando(null)} titulo="Editar livro / programa">
        {editando && (
          <form className="form form--compacto" onSubmit={guardarEdicao}>
            <div className="campo">
              <label htmlFor="ed-titulo">Título</label>
              <input id="ed-titulo" required value={formEdit.titulo} onChange={(e) => setFormEdit((f) => ({ ...f, titulo: e.target.value }))} />
            </div>
            <div className="form-dupla">
              <div className="campo">
                <label htmlFor="ed-classe">Classe</label>
                <select id="ed-classe" value={formEdit.classe} onChange={(e) => setFormEdit((f) => ({ ...f, classe: e.target.value }))}>
                  <option value="">Geral</option>
                  {CLASSES.map((c) => (
                    <option key={c} value={c}>{c}ª Classe</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label htmlFor="ed-cat">Categoria</label>
                <select
                  id="ed-cat"
                  value={formEdit.categoria}
                  onChange={(e) => setFormEdit((f) => ({ ...f, categoria: e.target.value as 'manual' | 'programa' | 'guia' }))}
                >
                  <option value="manual">Manual</option>
                  <option value="programa">Programa</option>
                  <option value="guia">Guia</option>
                </select>
              </div>
            </div>
            <div className="campo">
              <label htmlFor="ed-autor">Autor</label>
              <input id="ed-autor" value={formEdit.autor} onChange={(e) => setFormEdit((f) => ({ ...f, autor: e.target.value }))} />
            </div>
            <div className="campo">
              <label htmlFor="ed-desc">Descrição</label>
              <input id="ed-desc" value={formEdit.descricao} onChange={(e) => setFormEdit((f) => ({ ...f, descricao: e.target.value }))} />
            </div>
            <label className="checkbox-termo">
              <input
                type="checkbox"
                checked={formEdit.publicado}
                onChange={(e) => setFormEdit((f) => ({ ...f, publicado: e.target.checked }))}
              />
              <span>Visível na Biblioteca para os utilizadores</span>
            </label>
            <div className="linha-accoes">
              <button type="button" className="btn btn--contorno btn--sm" onClick={() => setEditando(null)}>Cancelar</button>
              <button type="submit" className="btn btn--primario btn--sm" disabled={aGuardarEdit}>
                {aGuardarEdit ? <FontAwesomeIcon icon={faSpinner} spin /> : <FontAwesomeIcon icon={faCheck} />} Guardar
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Preview PDF */}
      <Modal
        aberto={Boolean(preview)}
        aoFechar={() => {
          if (preview?.url) URL.revokeObjectURL(preview.url);
          setPreview(null);
        }}
        titulo={preview?.titulo ?? 'PDF'}
        variante="largo"
      >
        {preview && <iframe src={preview.url} title={preview.titulo} className="pdf-preview__frame" />}
      </Modal>
    </div>
  );
}
