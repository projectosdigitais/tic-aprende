'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faDatabase,
  faPlus,
  faPenToSquare,
  faTrash,
  faSpinner,
  faCheck,
  faArrowsRotate,
  faCloudArrowUp,
  faCloudArrowDown,
  faMagnifyingGlass,
  faCircleCheck,
  faCircleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import Modal from '@/components/Modal';
import { Aviso, SkeletonLista, Vazio } from '@/components/Estados';
import { apiConteudos, ErroApi } from '@/lib/api';

interface UnidadeResumo {
  numero: number;
  trimestre: string;
  titulo: string;
  subtemas: number;
  perguntas: number;
}

interface ClasseResumo {
  classe: number;
  nome: string;
  tabela: string;
  unidades: number;
  temas: number;
  subtemas: number;
  perguntas: number;
  listaUnidades: UnidadeResumo[];
}

interface ResumoD1 {
  totalSubtemasGeral: number;
  totalPerguntasGeral: number;
  planilhaWebhookConfigurado: boolean;
  classes: ClasseResumo[];
}

interface PerguntaForm {
  tipo: 'multipla' | 'vf';
  enunciado: string;
  opcoes: string[];
  respostaCorrecta: string;
  explicacao: string;
}

interface SubtemaAdmin {
  id: number;
  classe: number;
  disciplina: string;
  trimestre: '1º Trimestre' | '2º Trimestre' | '3º Trimestre';
  numero_unidade_tematica: number;
  unidade_titulo: string;
  tema: string;
  subtema: string;
  conteudos: string;
  resumo: string;
  objectivos: string;
  sugestoes: string;
  total_perguntas: number;
  perguntasLista: PerguntaForm[];
}

function novaPerguntaVazia(tipo: 'multipla' | 'vf' = 'multipla'): PerguntaForm {
  return tipo === 'vf'
    ? {
        tipo: 'vf',
        enunciado: '',
        opcoes: ['Verdadeiro', 'Falso'],
        respostaCorrecta: 'Verdadeiro',
        explicacao: '',
      }
    : {
        tipo: 'multipla',
        enunciado: '',
        opcoes: ['', '', '', ''],
        respostaCorrecta: 'A',
        explicacao: '',
      };
}

function criarFormVazio(classe: number, unidadePadrao?: UnidadeResumo) {
  return {
    id: null as number | null,
    classe,
    disciplina: 'TIC',
    trimestre: (unidadePadrao?.trimestre as '1º Trimestre' | '2º Trimestre' | '3º Trimestre') || '1º Trimestre',
    numero_unidade_tematica: unidadePadrao?.numero ?? 1,
    unidade_titulo: unidadePadrao?.titulo ?? '',
    tema: '',
    subtema: '',
    conteudos: '',
    resumo: '',
    objectivos: '- Definir \n- Identificar \n- Aplicar ',
    sugestoes: '',
    perguntasLista: [novaPerguntaVazia('multipla'), novaPerguntaVazia('multipla'), novaPerguntaVazia('vf')],
  };
}

function verificarInfinitivo(texto: string): string | null {
  const linhas = texto
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
  if (linhas.length === 0) return 'Escreva pelo menos um objectivo.';
  for (const l of linhas) {
    const p1 = (l.split(/\s+/)[0] ?? '').toLowerCase().replace(/[^a-zà-ú-]/g, '');
    if (!/(ar|er|ir|or)(-se)?$/.test(p1)) {
      return `O objectivo "${l.slice(0, 32)}…" deve começar por verbo no infinitivo (ex.: Definir, Explicar, Criar).`;
    }
  }
  return null;
}

export default function AbaBancoD1() {
  const [resumo, setResumo] = useState<ResumoD1 | null>(null);
  const [classeSel, setClasseSel] = useState<number>(7);
  const [itens, setItens] = useState<SubtemaAdmin[]>([]);
  const [busca, setBusca] = useState('');
  const [carregandoResumo, setCarregandoResumo] = useState(true);
  const [carregandoItens, setCarregandoItens] = useState(false);
  const [aSincronizar, setASincronizar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  // Modal Editor Guiado (Criar / Editar Subtema Completo)
  const [modalAberto, setModalAberto] = useState(false);
  const [form, setForm] = useState(() => criarFormVazio(7));
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [aGuardar, setAGuardar] = useState(false);

  const carregarResumo = useCallback(async () => {
    setCarregandoResumo(true);
    setErro(null);
    try {
      const r = await apiConteudos<ResumoD1>('/admin/d1/resumo');
      setResumo(r);
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao consultar o banco D1.');
    } finally {
      setCarregandoResumo(false);
    }
  }, []);

  const carregarClasse = useCallback(async (cl: number) => {
    setCarregandoItens(true);
    setErro(null);
    try {
      const r = await apiConteudos<{ itens: SubtemaAdmin[] }>(`/admin/d1/classe/${cl}`);
      setItens(r.itens);
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : `Erro ao carregar a ${cl}ª Classe.`);
    } finally {
      setCarregandoItens(false);
    }
  }, []);

  useEffect(() => {
    void carregarResumo();
  }, [carregarResumo]);

  useEffect(() => {
    void carregarClasse(classeSel);
  }, [classeSel, carregarClasse]);

  const classeInfo = resumo?.classes.find((c) => c.classe === classeSel);

  function abrirNovo() {
    setErroForm(null);
    setForm(criarFormVazio(classeSel, classeInfo?.listaUnidades[0]));
    setModalAberto(true);
  }

  function abrirEditar(item: SubtemaAdmin) {
    setErroForm(null);
    const lista =
      item.perguntasLista && item.perguntasLista.length >= 3
        ? item.perguntasLista.map((p) => ({
            ...p,
            opcoes: p.tipo === 'multipla' ? [...p.opcoes, '', '', '', ''].slice(0, 4) : ['Verdadeiro', 'Falso'],
          }))
        : [novaPerguntaVazia('multipla'), novaPerguntaVazia('multipla'), novaPerguntaVazia('vf')];

    setForm({
      id: item.id,
      classe: item.classe,
      disciplina: item.disciplina || 'TIC',
      trimestre: item.trimestre,
      numero_unidade_tematica: item.numero_unidade_tematica,
      unidade_titulo: item.unidade_titulo,
      tema: item.tema,
      subtema: item.subtema,
      conteudos: item.conteudos,
      resumo: item.resumo,
      objectivos: item.objectivos,
      sugestoes: item.sugestoes,
      perguntasLista: lista,
    });
    setModalAberto(true);
  }

  function actualizarPergunta(idx: number, patch: Partial<PerguntaForm>) {
    setForm((f) => {
      const copia = [...f.perguntasLista];
      const actual = { ...copia[idx], ...patch };
      if (patch.tipo === 'vf') {
        actual.opcoes = ['Verdadeiro', 'Falso'];
        if (actual.respostaCorrecta !== 'Verdadeiro' && actual.respostaCorrecta !== 'Falso') {
          actual.respostaCorrecta = 'Verdadeiro';
        }
      } else if (patch.tipo === 'multipla') {
        if (actual.opcoes.length !== 4 || actual.opcoes[0] === 'Verdadeiro') {
          actual.opcoes = ['', '', '', ''];
        }
        if (!['A', 'B', 'C', 'D'].includes(actual.respostaCorrecta)) {
          actual.respostaCorrecta = 'A';
        }
      }
      copia[idx] = actual;
      return { ...f, perguntasLista: copia };
    });
  }

  function actualizarOpcao(idxPerg: number, idxOpc: number, valor: string) {
    setForm((f) => {
      const copia = [...f.perguntasLista];
      const opcs = [...copia[idxPerg].opcoes];
      opcs[idxOpc] = valor;
      copia[idxPerg] = { ...copia[idxPerg], opcoes: opcs };
      return { ...f, perguntasLista: copia };
    });
  }

  function removerPergunta(idx: number) {
    if (form.perguntasLista.length <= 3) return;
    setForm((f) => ({ ...f, perguntasLista: f.perguntasLista.filter((_, i) => i !== idx) }));
  }

  function validarFormularioLocal(): string | null {
    if (!form.unidade_titulo.trim()) return 'Preencha o título da Unidade Temática.';
    if (!form.tema.trim()) return 'Preencha o Tema.';
    if (!form.subtema.trim()) return 'Preencha o Subtema.';
    if (form.conteudos.trim().length < 40) return 'O conteúdo didáctico deve ter pelo menos 40 caracteres.';
    if (form.resumo.trim().length < 20) return 'O resumo deve ter pelo menos 20 caracteres.';
    const errObj = verificarInfinitivo(form.objectivos);
    if (errObj) return errObj;
    if (form.sugestoes.trim().length < 10) return 'Preencha as sugestões pedagógicas.';
    if (form.perguntasLista.length < 3) return 'Cada subtema deve ter no mínimo 3 perguntas completas.';
    for (let i = 0; i < form.perguntasLista.length; i++) {
      const p = form.perguntasLista[i];
      if (p.enunciado.trim().length < 6) return `Pergunta ${i + 1}: escreva o enunciado completo.`;
      if (p.tipo === 'multipla' && p.opcoes.some((o) => !o.trim())) {
        return `Pergunta ${i + 1}: preencha todas as 4 opções (A, B, C e D).`;
      }
      if (p.explicacao.trim().length < 6) return `Pergunta ${i + 1}: escreva a explicação da resposta.`;
    }
    return null;
  }

  async function guardarSubtema(ev: FormEvent) {
    ev.preventDefault();
    setErroForm(null);
    const errLocal = validarFormularioLocal();
    if (errLocal) {
      setErroForm(errLocal);
      return;
    }

    setAGuardar(true);
    try {
      const payload = {
        disciplina: form.disciplina || 'TIC',
        trimestre: form.trimestre,
        numero_unidade_tematica: Number(form.numero_unidade_tematica),
        unidade_titulo: form.unidade_titulo.trim(),
        tema: form.tema.trim(),
        subtema: form.subtema.trim(),
        conteudos: form.conteudos.trim(),
        resumo: form.resumo.trim(),
        objectivos: form.objectivos.trim(),
        sugestoes: form.sugestoes.trim(),
        perguntasLista: form.perguntasLista.map((p) => ({
          tipo: p.tipo,
          enunciado: p.enunciado.trim(),
          opcoes: p.tipo === 'multipla' ? p.opcoes.map((o) => o.trim()) : ['Verdadeiro', 'Falso'],
          respostaCorrecta: p.respostaCorrecta,
          explicacao: p.explicacao.trim(),
        })),
      };

      const resp = form.id
        ? await apiConteudos<{ backupPlanilha?: { enviado: boolean } }>(
            `/admin/d1/classe/${form.classe}/subtema/${form.id}`,
            { metodo: 'PATCH', corpo: payload }
          )
        : await apiConteudos<{ backupPlanilha?: { enviado: boolean } }>(
            `/admin/d1/classe/${form.classe}/subtema`,
            { metodo: 'POST', corpo: payload }
          );

      setModalAberto(false);
      const notaBackup = resp.backupPlanilha?.enviado
        ? ' Cópia de segurança enviada automaticamente para a Planilha Google!'
        : ' Gravado no D1 (configure o Web App GAS para backup automático na Planilha).';
      setOkMsg(`Subtema "${form.subtema}" guardado com ${form.perguntasLista.length} perguntas!${notaBackup}`);
      await Promise.all([carregarResumo(), carregarClasse(classeSel)]);
    } catch (e) {
      setErroForm(e instanceof ErroApi ? e.message : 'Não foi possível guardar o subtema.');
    } finally {
      setAGuardar(false);
    }
  }

  async function eliminarSubtema(item: SubtemaAdmin) {
    if (!window.confirm(`Eliminar o subtema "${item.subtema}" da ${item.classe}ª Classe?`)) return;
    setErro(null);
    try {
      await apiConteudos(`/admin/d1/classe/${item.classe}/subtema/${item.id}`, { metodo: 'DELETE' });
      setOkMsg(`Subtema "${item.subtema}" eliminado do D1.`);
      await Promise.all([carregarResumo(), carregarClasse(classeSel)]);
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível eliminar o subtema.');
    }
  }

  async function sincronizarBidireccional(direcao: 'd1_para_planilha' | 'planilha_para_d1', alvo: number | 'todas') {
    setASincronizar(true);
    setErro(null);
    setOkMsg(null);
    try {
      await apiConteudos('/admin/d1/sincronizar-planilha', {
        metodo: 'POST',
        corpo: { direcao, classe: alvo },
      });
      setOkMsg(
        direcao === 'd1_para_planilha'
          ? 'Backup D1 → Planilha Google concluído com sucesso!'
          : 'Importação Planilha Google → D1 concluída com sucesso!'
      );
      await Promise.all([carregarResumo(), carregarClasse(classeSel)]);
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro na sincronização com a Planilha Google.');
    } finally {
      setASincronizar(false);
    }
  }

  const termo = busca.trim().toLowerCase();
  const visiveis = itens.filter(
    (it) =>
      !termo ||
      it.subtema.toLowerCase().includes(termo) ||
      it.tema.toLowerCase().includes(termo) ||
      it.unidade_titulo.toLowerCase().includes(termo)
  );

  return (
    <div className="admin-sec">
      {carregandoResumo && <SkeletonLista quantidade={2} />}

      {resumo && (
        <>
          {/* Resumo Geral D1 + Estado Backup Planilha */}
          <div className="admin-kpis">
            <div className="stat-card">
              <span className="stat-card__icone"><FontAwesomeIcon icon={faDatabase} /></span>
              <strong>6 Classes</strong>
              <small>classe_7 .. classe_12</small>
            </div>
            <div className="stat-card">
              <span className="stat-card__icone stat-card__icone--ok"><FontAwesomeIcon icon={faCircleCheck} /></span>
              <strong>{resumo.totalSubtemasGeral}</strong>
              <small>Subtemas publicados</small>
            </div>
            <div className="stat-card">
              <span className="stat-card__icone stat-card__icone--ouro"><FontAwesomeIcon icon={faArrowsRotate} /></span>
              <strong>{resumo.totalPerguntasGeral}</strong>
              <small>Questões no banco D1</small>
            </div>
          </div>

          {/* Barra de Sincronização Bidireccional Planilha ↔ D1 */}
          <section className="admin-card admin-sync-card">
            <div className="admin-sync-card__topo">
              <div>
                <h3>
                  <FontAwesomeIcon icon={faArrowsRotate} /> Sincronização Bidireccional (Planilha Google ↔ D1)
                </h3>
                <p>
                  {resumo.planilhaWebhookConfigurado
                    ? 'Ligação bidireccional activa: qualquer alteração no D1 envia backup automático para a Planilha Google.'
                    : 'Para activar o backup automático em tempo real D1 → Planilha, publique o gas/Code.gs como App da Web e grave o endereço em SHEETS_WEBHOOK_URL no Worker de Conteúdos.'}
                </p>
              </div>
              <div className="admin-sync-card__btns">
                <button
                  type="button"
                  className="btn btn--contorno btn--sm"
                  disabled={aSincronizar || !resumo.planilhaWebhookConfigurado}
                  onClick={() => void sincronizarBidireccional('d1_para_planilha', classeSel)}
                >
                  <FontAwesomeIcon icon={faCloudArrowUp} /> Backup {classeSel}ª → Planilha
                </button>
                <button
                  type="button"
                  className="btn btn--contorno btn--sm"
                  disabled={aSincronizar || !resumo.planilhaWebhookConfigurado}
                  onClick={() => void sincronizarBidireccional('planilha_para_d1', classeSel)}
                >
                  <FontAwesomeIcon icon={faCloudArrowDown} /> Importar Planilha → {classeSel}ª
                </button>
              </div>
            </div>
          </section>

          {/* Grelha das 6 classes do D1 */}
          <section className="admin-classes-grid">
            {resumo.classes.map((c) => (
              <button
                key={c.classe}
                type="button"
                className={`admin-classe-card${classeSel === c.classe ? ' activo' : ''}`}
                onClick={() => setClasseSel(c.classe)}
              >
                <strong>{c.nome}</strong>
                <span>{c.unidades} unid. · {c.temas} temas</span>
                <small>{c.subtemas} subtemas · <b>{c.perguntas} perguntas</b></small>
              </button>
            ))}
          </section>

          {/* Unidades Temáticas da Classe Seleccionada */}
          {classeInfo && classeInfo.listaUnidades.length > 0 && (
            <section className="admin-card">
              <h3 className="admin-card__titulo">
                Unidades Temáticas da {classeInfo.nome} ({classeInfo.listaUnidades.length})
              </h3>
              <div className="admin-unidades-lista">
                {classeInfo.listaUnidades.map((u) => (
                  <div key={u.numero} className="admin-unidade-pill">
                    <span className="badge badge--azul">Unidade {u.numero}</span>
                    <strong>{u.titulo}</strong>
                    <small>{u.trimestre} · {u.subtemas} subtemas · {u.perguntas} perguntas</small>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Barra de Acção + Pesquisa na Classe */}
      <div className="admin-barra-accoes">
        <div className="input-wrap" style={{ flex: 1 }}>
          <FontAwesomeIcon icon={faMagnifyingGlass} className="input-icone" />
          <input
            type="search"
            placeholder={`Pesquisar subtema ou tema na ${classeSel}ª Classe…`}
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        <button type="button" className="btn btn--primario btn--sm" onClick={abrirNovo}>
          <FontAwesomeIcon icon={faPlus} /> Adicionar conteúdo na {classeSel}ª Classe
        </button>
      </div>

      {okMsg && <p className="alerta-inline alerta-inline--ok">{okMsg}</p>}
      {erro && <Aviso mensagem={erro} aoRepetir={() => void carregarClasse(classeSel)} />}
      {carregandoItens && <SkeletonLista quantidade={4} />}

      {!carregandoItens && visiveis.length === 0 && (
        <Vazio titulo="Nenhum subtema encontrado" texto="Adicione um novo conteúdo completo ou ajuste a pesquisa." />
      )}

      {!carregandoItens && visiveis.length > 0 && (
        <section className="admin-lista">
          {visiveis.map((it) => (
            <article key={it.id} className="admin-user-card">
              <div className="admin-user-card__info">
                <div className="admin-user-card__topo">
                  <span className="badge badge--azul">Unid. {it.numero_unidade_tematica}</span>
                  <span className="badge badge--neutro">{it.trimestre}</span>
                  <span className="badge badge--suave">{it.total_perguntas} perguntas</span>
                </div>
                <strong>{it.subtema}</strong>
                <small className="admin-user-card__data">{it.tema}</small>
              </div>
              <div className="admin-user-card__accoes">
                <button type="button" className="btn btn--contorno btn--sm" onClick={() => abrirEditar(it)}>
                  <FontAwesomeIcon icon={faPenToSquare} /> Editar
                </button>
                <button type="button" className="btn btn--fantasma-perigo btn--sm" onClick={() => void eliminarSubtema(it)}>
                  <FontAwesomeIcon icon={faTrash} />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* MODAL EDITOR GUIADO À PROVA DE ERROS (TODOS OS CAMPOS + CONSTRUTOR DE PERGUNTAS) */}
      <Modal
        aberto={modalAberto}
        aoFechar={() => setModalAberto(false)}
        titulo={form.id ? `Editar subtema · ${form.classe}ª Classe` : `Novo conteúdo completo · ${form.classe}ª Classe`}
        variante="largo"
      >
        <form className="form form--compacto" onSubmit={guardarSubtema} noValidate>
          <p className="modal__intro">
            Preencha todos os campos obrigatórios abaixo. O sistema valida e formata automaticamente as perguntas,
            opções, respostas e explicações antes de gravar no D1 e na Planilha.
          </p>

          <div className="admin-form-grid">
            <div className="campo">
              <label htmlFor="d1-trim">Trimestre *</label>
              <select
                id="d1-trim"
                value={form.trimestre}
                onChange={(e) =>
                  setForm((f) => ({ ...f, trimestre: e.target.value as '1º Trimestre' | '2º Trimestre' | '3º Trimestre' }))
                }
              >
                <option value="1º Trimestre">1º Trimestre</option>
                <option value="2º Trimestre">2º Trimestre</option>
                <option value="3º Trimestre">3º Trimestre</option>
              </select>
            </div>
            <div className="campo">
              <label htmlFor="d1-unid-num">Nº Unidade Temática *</label>
              <input
                id="d1-unid-num"
                type="number"
                min={1}
                max={20}
                required
                value={form.numero_unidade_tematica}
                onChange={(e) => {
                  const num = Math.max(1, Number(e.target.value) || 1);
                  const existente = classeInfo?.listaUnidades.find((u) => u.numero === num);
                  setForm((f) => ({
                    ...f,
                    numero_unidade_tematica: num,
                    unidade_titulo: existente ? existente.titulo : f.unidade_titulo,
                  }));
                }}
              />
            </div>
          </div>

          <div className="campo">
            <label htmlFor="d1-unid-tit">Título da Unidade Temática *</label>
            <input
              id="d1-unid-tit"
              required
              placeholder="Ex.: Sistemas Informáticos e Aplicações"
              value={form.unidade_titulo}
              onChange={(e) => setForm((f) => ({ ...f, unidade_titulo: e.target.value }))}
            />
          </div>

          <div className="admin-form-grid">
            <div className="campo">
              <label htmlFor="d1-tema">Tema *</label>
              <input
                id="d1-tema"
                required
                placeholder="Ex.: Segurança Digital"
                value={form.tema}
                onChange={(e) => setForm((f) => ({ ...f, tema: e.target.value }))}
              />
            </div>
            <div className="campo">
              <label htmlFor="d1-subtema">Subtema *</label>
              <input
                id="d1-subtema"
                required
                placeholder="Ex.: Protecção de dados e senhas seguras"
                value={form.subtema}
                onChange={(e) => setForm((f) => ({ ...f, subtema: e.target.value }))}
              />
            </div>
          </div>

          <div className="campo">
            <label htmlFor="d1-conteudos">Conteúdo Didáctico Completo * ({form.conteudos.trim().length} caracteres)</label>
            <textarea
              id="d1-conteudos"
              rows={6}
              required
              placeholder="Escreva a explicação detalhada, exemplos práticos e conceitos do subtema…"
              value={form.conteudos}
              onChange={(e) => setForm((f) => ({ ...f, conteudos: e.target.value }))}
            />
          </div>

          <div className="campo">
            <label htmlFor="d1-resumo">Resumo Essencial *</label>
            <textarea
              id="d1-resumo"
              rows={3}
              required
              placeholder="Síntese directa dos pontos-chave para revisão rápida…"
              value={form.resumo}
              onChange={(e) => setForm((f) => ({ ...f, resumo: e.target.value }))}
            />
          </div>

          <div className="campo">
            <label htmlFor="d1-obj">Objectivos de Aprendizagem * (cada linha começa por verbo no infinitivo)</label>
            <textarea
              id="d1-obj"
              rows={3}
              required
              placeholder="- Definir ...\n- Explicar ...\n- Aplicar ..."
              value={form.objectivos}
              onChange={(e) => setForm((f) => ({ ...f, objectivos: e.target.value }))}
            />
          </div>

          <div className="campo">
            <label htmlFor="d1-sug">Sugestões Pedagógicas / Como Aprender Melhor *</label>
            <textarea
              id="d1-sug"
              rows={2}
              required
              placeholder="Actividades práticas ou metodologia recomendada para dominar o subtema…"
              value={form.sugestoes}
              onChange={(e) => setForm((f) => ({ ...f, sugestoes: e.target.value }))}
            />
          </div>

          {/* CONSTRUTOR VISUAL DE PERGUNTAS (MÍNIMO 3, SEM LIMITE FIXO EM 3) */}
          <div className="admin-perguntas-sec">
            <div className="admin-perguntas-sec__topo">
              <div>
                <h4>Questões de Avaliação ({form.perguntasLista.length} · mínimo 3)</h4>
                <small>Adicione quantas questões o conteúdo permitir (múltipla escolha ou verdadeiro/falso).</small>
              </div>
              <div className="admin-presets">
                <button
                  type="button"
                  className="btn btn--contorno btn--sm"
                  onClick={() => setForm((f) => ({ ...f, perguntasLista: [...f.perguntasLista, novaPerguntaVazia('multipla')] }))}
                >
                  <FontAwesomeIcon icon={faPlus} /> Múltipla Escolha
                </button>
                <button
                  type="button"
                  className="btn btn--contorno btn--sm"
                  onClick={() => setForm((f) => ({ ...f, perguntasLista: [...f.perguntasLista, novaPerguntaVazia('vf')] }))}
                >
                  <FontAwesomeIcon icon={faPlus} /> V/F
                </button>
              </div>
            </div>

            {form.perguntasLista.map((p, idx) => (
              <div key={idx} className="admin-q-card">
                <div className="admin-q-card__topo">
                  <strong>Pergunta {idx + 1}</strong>
                  <div className="admin-presets">
                    <select
                      value={p.tipo}
                      onChange={(e) => actualizarPergunta(idx, { tipo: e.target.value as 'multipla' | 'vf' })}
                      aria-label={`Tipo da pergunta ${idx + 1}`}
                    >
                      <option value="multipla">Múltipla Escolha (A–D)</option>
                      <option value="vf">Verdadeiro ou Falso</option>
                    </select>
                    {form.perguntasLista.length > 3 && (
                      <button
                        type="button"
                        className="btn btn--fantasma-perigo btn--sm"
                        onClick={() => removerPergunta(idx)}
                        title="Remover pergunta"
                      >
                        <FontAwesomeIcon icon={faTrash} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="campo">
                  <label>Enunciado *</label>
                  <input
                    required
                    placeholder="Escreva a pergunta clara e objectiva…"
                    value={p.enunciado}
                    onChange={(e) => actualizarPergunta(idx, { enunciado: e.target.value })}
                  />
                </div>

                {p.tipo === 'multipla' ? (
                  <div className="admin-opcoes-grid">
                    {(['A', 'B', 'C', 'D'] as const).map((letra, iOpc) => (
                      <div key={letra} className="campo">
                        <label>Opção {letra} *</label>
                        <input
                          required
                          placeholder={`Texto da opção ${letra}`}
                          value={p.opcoes[iOpc] ?? ''}
                          onChange={(e) => actualizarOpcao(idx, iOpc, e.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="admin-form-grid">
                  <div className="campo">
                    <label>Resposta Correcta *</label>
                    {p.tipo === 'multipla' ? (
                      <select
                        value={p.respostaCorrecta}
                        onChange={(e) => actualizarPergunta(idx, { respostaCorrecta: e.target.value })}
                      >
                        <option value="A">Opção A</option>
                        <option value="B">Opção B</option>
                        <option value="C">Opção C</option>
                        <option value="D">Opção D</option>
                      </select>
                    ) : (
                      <select
                        value={p.respostaCorrecta}
                        onChange={(e) => actualizarPergunta(idx, { respostaCorrecta: e.target.value })}
                      >
                        <option value="Verdadeiro">Verdadeiro</option>
                        <option value="Falso">Falso</option>
                      </select>
                    )}
                  </div>
                  <div className="campo">
                    <label>Explicação da correcção *</label>
                    <input
                      required
                      placeholder="Explique de forma resumida porque esta é a resposta certa…"
                      value={p.explicacao}
                      onChange={(e) => actualizarPergunta(idx, { explicacao: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {erroForm && (
            <p className="alerta-inline" role="alert">
              <FontAwesomeIcon icon={faCircleExclamation} /> <span>{erroForm}</span>
            </p>
          )}

          <div className="linha-accoes">
            <button type="button" className="btn btn--contorno" onClick={() => setModalAberto(false)} disabled={aGuardar}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--primario" disabled={aGuardar}>
              {aGuardar ? (
                <>
                  <FontAwesomeIcon icon={faSpinner} spin /> A gravar no D1…
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faCheck} /> Guardar no D1 (+ Backup Planilha)
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
