'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUsers,
  faGraduationCap,
  faChalkboardUser,
  faCalendarDays,
  faMagnifyingGlass,
  faPenToSquare,
  faChartLine,
  faTrash,
  faSpinner,
  faCheck,
  faRotateRight,
  faTrophy,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import Modal from '@/components/Modal';
import { Aviso, SkeletonLista, Vazio } from '@/components/Estados';
import { apiAuth, ErroApi } from '@/lib/api';
import { CLASSES, formatarDataCurta, formatarNota20, nomeClasse } from '@/lib/util';
import type { ErroGuardado, Nivel, RespostaProgresso } from '@/lib/tipos';

interface UtilizadorAdmin {
  uid: string;
  nome: string;
  celular: string;
  nivel: Nivel;
  classe: number | null;
  escola: string;
  email: string | null;
  provedor: string | null;
  criadoEm: string | null;
}

interface RespostaUtilizadores {
  estatisticas: {
    totalGeral: number;
    totalFiltrado: number;
    totalEstudantes: number;
    totalProfessores: number;
    novosHoje: number;
    novos7Dias: number;
    novos30Dias: number;
    porClasse: Record<number, number>;
  };
  utilizadores: UtilizadorAdmin[];
}

interface DetalhesUtilizador {
  utilizador: UtilizadorAdmin;
  progresso: RespostaProgresso;
  erros: ErroGuardado[];
}

function isoDataHoje(offsetDias = 0): string {
  const d = new Date(Date.now() - offsetDias * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export default function AbaUtilizadores() {
  const [dados, setDados] = useState<RespostaUtilizadores | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [avisoOk, setAvisoOk] = useState<string | null>(null);

  // Filtros
  const [busca, setBusca] = useState('');
  const [nivel, setNivel] = useState<'' | Nivel>('');
  const [classe, setClasse] = useState('');
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');

  // Modal Editar
  const [editando, setEditando] = useState<UtilizadorAdmin | null>(null);
  const [formEdit, setFormEdit] = useState({ nome: '', celular: '', nivel: 'estudante' as Nivel, classe: '7', escola: '' });
  const [aGuardar, setAGuardar] = useState(false);

  // Modal Detalhes / Pontuações
  const [detalhes, setDetalhes] = useState<DetalhesUtilizador | null>(null);
  const [carregandoDet, setCarregandoDet] = useState(false);
  const [modalDetAberto, setModalDetAberto] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    const qs = new URLSearchParams();
    if (busca.trim()) qs.set('busca', busca.trim());
    if (nivel) qs.set('nivel', nivel);
    if (classe) qs.set('classe', classe);
    if (inicio) qs.set('inicio', inicio);
    if (fim) qs.set('fim', fim);
    try {
      const r = await apiAuth<RespostaUtilizadores>(
        qs.toString() ? `/admin/utilizadores?${qs.toString()}` : '/admin/utilizadores'
      );
      setDados(r);
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível carregar os utilizadores.');
    } finally {
      setCarregando(false);
    }
  }, [busca, nivel, classe, inicio, fim]);

  useEffect(() => {
    const t = setTimeout(() => void carregar(), 180);
    return () => clearTimeout(t);
  }, [carregar]);

  function aplicarIntervalo(dias: number | null) {
    if (dias === null) {
      setInicio('');
      setFim('');
    } else {
      setInicio(isoDataHoje(dias));
      setFim(isoDataHoje(0));
    }
  }

  function abrirEdicao(u: UtilizadorAdmin) {
    setEditando(u);
    setFormEdit({
      nome: u.nome,
      celular: u.celular,
      nivel: u.nivel,
      classe: String(u.classe ?? 7),
      escola: u.escola,
    });
  }

  async function guardarEdicao(ev: FormEvent) {
    ev.preventDefault();
    if (!editando) return;
    setAGuardar(true);
    setErro(null);
    try {
      await apiAuth(`/admin/utilizadores/${encodeURIComponent(editando.uid)}`, {
        metodo: 'PATCH',
        corpo: {
          nome: formEdit.nome.trim(),
          celular: formEdit.celular.trim(),
          nivel: formEdit.nivel,
          classe: Number(formEdit.classe),
          escola: formEdit.escola.trim(),
        },
      });
      setEditando(null);
      setAvisoOk(`Dados de ${formEdit.nome} actualizados com sucesso.`);
      await carregar();
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível actualizar o utilizador.');
    } finally {
      setAGuardar(false);
    }
  }

  async function abrirDetalhes(u: UtilizadorAdmin) {
    setModalDetAberto(true);
    setCarregandoDet(true);
    setDetalhes(null);
    try {
      const r = await apiAuth<DetalhesUtilizador>(`/admin/utilizadores/${encodeURIComponent(u.uid)}/detalhes`);
      setDetalhes(r);
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Erro ao carregar pontuações do utilizador.');
      setModalDetAberto(false);
    } finally {
      setCarregandoDet(false);
    }
  }

  async function eliminarUtilizador(u: UtilizadorAdmin) {
    const ok = window.confirm(`Tem a certeza que pretende remover o perfil de "${u.nome}" (${u.email ?? u.celular})?`);
    if (!ok) return;
    setErro(null);
    try {
      await apiAuth(`/admin/utilizadores/${encodeURIComponent(u.uid)}`, { metodo: 'DELETE' });
      setAvisoOk(`Perfil de ${u.nome} removido.`);
      await carregar();
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível remover o perfil.');
    }
  }

  const est = dados?.estatisticas;

  return (
    <div className="admin-sec">
      {est && (
        <section className="admin-kpis">
          <div className="stat-card">
            <span className="stat-card__icone"><FontAwesomeIcon icon={faUsers} /></span>
            <strong>{est.totalGeral}</strong>
            <small>Total registados</small>
          </div>
          <div className="stat-card">
            <span className="stat-card__icone"><FontAwesomeIcon icon={faGraduationCap} /></span>
            <strong>{est.totalEstudantes}</strong>
            <small>Estudantes</small>
          </div>
          <div className="stat-card">
            <span className="stat-card__icone stat-card__icone--ok"><FontAwesomeIcon icon={faChalkboardUser} /></span>
            <strong>{est.totalProfessores}</strong>
            <small>Professores</small>
          </div>
          <div className="stat-card">
            <span className="stat-card__icone stat-card__icone--ouro"><FontAwesomeIcon icon={faCalendarDays} /></span>
            <strong>+{est.novos7Dias}</strong>
            <small>Últimos 7 dias (Hoje: {est.novosHoje})</small>
          </div>
        </section>
      )}

      {/* Barra de filtros por pesquisa, nível, classe e intervalo de datas */}
      <section className="admin-card">
        <div className="admin-filtros-grid">
          <div className="input-wrap">
            <FontAwesomeIcon icon={faMagnifyingGlass} className="input-icone" />
            <input
              type="search"
              placeholder="Pesquisar por nome, email, escola ou celular…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <select value={nivel} onChange={(e) => setNivel(e.target.value as '' | Nivel)} aria-label="Filtrar por nível">
            <option value="">Todos os níveis</option>
            <option value="estudante">Estudantes</option>
            <option value="professor">Professores</option>
          </select>

          <select value={classe} onChange={(e) => setClasse(e.target.value)} aria-label="Filtrar por classe">
            <option value="">Todas as classes</option>
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                {c}ª Classe {est ? `(${est.porClasse[c] ?? 0})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="admin-datas-linha">
          <label className="admin-data-campo">
            <span>Registo de:</span>
            <input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </label>
          <label className="admin-data-campo">
            <span>até:</span>
            <input type="date" value={fim} onChange={(e) => setFim(e.target.value)} />
          </label>
          <div className="admin-presets">
            <button type="button" className={`pill-cat${!inicio && !fim ? ' activo' : ''}`} onClick={() => aplicarIntervalo(null)}>
              Todos
            </button>
            <button type="button" className="pill-cat" onClick={() => aplicarIntervalo(0)}>
              Hoje
            </button>
            <button type="button" className="pill-cat" onClick={() => aplicarIntervalo(7)}>
              7 dias
            </button>
            <button type="button" className="pill-cat" onClick={() => aplicarIntervalo(30)}>
              30 dias
            </button>
            <button type="button" className="btn btn--contorno btn--sm" onClick={() => void carregar()}>
              <FontAwesomeIcon icon={faRotateRight} /> Actualizar
            </button>
          </div>
        </div>
      </section>

      {avisoOk && <p className="alerta-inline alerta-inline--ok">{avisoOk}</p>}
      {erro && <Aviso mensagem={erro} aoRepetir={() => void carregar()} />}
      {carregando && <SkeletonLista quantidade={4} />}

      {!carregando && dados && dados.utilizadores.length === 0 && (
        <Vazio titulo="Nenhum utilizador encontrado" texto="Ajuste os filtros ou o intervalo de datas seleccionado." />
      )}

      {!carregando && dados && dados.utilizadores.length > 0 && (
        <section className="admin-lista">
          <p className="admin-contador">
            A mostrar <strong>{dados.utilizadores.length}</strong> de <strong>{dados.estatisticas.totalGeral}</strong> utilizadores
          </p>
          {dados.utilizadores.map((u) => (
            <article key={u.uid} className="admin-user-card">
              <div className="admin-user-card__info">
                <div className="admin-user-card__topo">
                  <strong>{u.nome || 'Sem nome'}</strong>
                  <span className={`badge ${u.nivel === 'professor' ? 'badge--suave' : 'badge--azul'}`}>
                    {u.nivel === 'professor' ? 'Professor' : 'Estudante'}
                  </span>
                  <span className="badge badge--neutro">{nomeClasse(u.classe)}</span>
                </div>
                <div className="admin-user-card__meta">
                  <span>{u.email ?? 'Sem email'}</span>
                  <span>·</span>
                  <span>{u.celular || '—'}</span>
                  <span>·</span>
                  <span>{u.escola || '—'}</span>
                </div>
                <small className="admin-user-card__data">
                  Registado em: {u.criadoEm ? formatarDataCurta(u.criadoEm) : '—'}
                </small>
              </div>
              <div className="admin-user-card__accoes">
                <button type="button" className="btn btn--contorno btn--sm" onClick={() => void abrirDetalhes(u)}>
                  <FontAwesomeIcon icon={faChartLine} /> Pontuações
                </button>
                <button type="button" className="btn btn--contorno btn--sm" onClick={() => abrirEdicao(u)}>
                  <FontAwesomeIcon icon={faPenToSquare} /> Editar
                </button>
                <button
                  type="button"
                  className="btn btn--fantasma-perigo btn--sm"
                  onClick={() => void eliminarUtilizador(u)}
                  aria-label={`Eliminar ${u.nome}`}
                >
                  <FontAwesomeIcon icon={faTrash} />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Modal Editar Utilizador */}
      <Modal aberto={Boolean(editando)} aoFechar={() => setEditando(null)} titulo="Editar utilizador">
        {editando && (
          <form className="form form--compacto" onSubmit={guardarEdicao}>
            <div className="campo">
              <label htmlFor="adm-nome">Nome completo</label>
              <input id="adm-nome" required value={formEdit.nome} onChange={(e) => setFormEdit((f) => ({ ...f, nome: e.target.value }))} />
            </div>
            <div className="campo">
              <label htmlFor="adm-cel">Celular</label>
              <input id="adm-cel" required value={formEdit.celular} onChange={(e) => setFormEdit((f) => ({ ...f, celular: e.target.value }))} />
            </div>
            <div className="form-dupla">
              <div className="campo">
                <label htmlFor="adm-nivel">Nível</label>
                <select id="adm-nivel" value={formEdit.nivel} onChange={(e) => setFormEdit((f) => ({ ...f, nivel: e.target.value as Nivel }))}>
                  <option value="estudante">Estudante</option>
                  <option value="professor">Professor</option>
                </select>
              </div>
              <div className="campo">
                <label htmlFor="adm-classe">Classe</label>
                <select id="adm-classe" value={formEdit.classe} onChange={(e) => setFormEdit((f) => ({ ...f, classe: e.target.value }))}>
                  {CLASSES.map((c) => (
                    <option key={c} value={c}>{c}ª Classe</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="campo">
              <label htmlFor="adm-escola">Escola</label>
              <input id="adm-escola" required value={formEdit.escola} onChange={(e) => setFormEdit((f) => ({ ...f, escola: e.target.value }))} />
            </div>
            <div className="linha-accoes">
              <button type="button" className="btn btn--contorno btn--sm" onClick={() => setEditando(null)}>Cancelar</button>
              <button type="submit" className="btn btn--primario btn--sm" disabled={aGuardar}>
                {aGuardar ? <FontAwesomeIcon icon={faSpinner} spin /> : <FontAwesomeIcon icon={faCheck} />} Guardar
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Detalhes & Pontuações do Utilizador */}
      <Modal
        aberto={modalDetAberto}
        aoFechar={() => setModalDetAberto(false)}
        titulo={detalhes ? `Desempenho · ${detalhes.utilizador.nome}` : 'A carregar desempenho…'}
        variante="largo"
      >
        {carregandoDet && <SkeletonLista quantidade={3} />}
        {detalhes && (
          <div className="admin-detalhes">
            <div className="admin-kpis">
              <div className="stat-card">
                <span className="stat-card__icone"><FontAwesomeIcon icon={faTrophy} /></span>
                <strong>{formatarNota20(detalhes.progresso.resumo.mediaNota20)} / 20</strong>
                <small>Média ({detalhes.progresso.resumo.mediaPercentagem}%)</small>
              </div>
              <div className="stat-card">
                <span className="stat-card__icone stat-card__icone--ouro"><FontAwesomeIcon icon={faChartLine} /></span>
                <strong>{formatarNota20(detalhes.progresso.resumo.melhorNota20)} / 20</strong>
                <small>Melhor nota</small>
              </div>
              <div className="stat-card">
                <span className="stat-card__icone stat-card__icone--ok"><FontAwesomeIcon icon={faCheck} /></span>
                <strong>{detalhes.progresso.resumo.totalSessoes}</strong>
                <small>Exercícios feitos</small>
              </div>
              <div className="stat-card">
                <span className="stat-card__icone stat-card__icone--alerta"><FontAwesomeIcon icon={faTriangleExclamation} /></span>
                <strong>{detalhes.erros.length}</strong>
                <small>Erros em revisão</small>
              </div>
            </div>

            {detalhes.progresso.historico.length === 0 ? (
              <Vazio titulo="Sem exercícios concluídos" texto="Este utilizador ainda não registou pontuações." />
            ) : (
              <ul className="prog-historico">
                {detalhes.progresso.historico.slice(0, 20).map((h) => (
                  <li key={h.id} className="prog-item">
                    <div className="prog-item__info">
                      <div className="prog-item__badges">
                        <span className="badge badge--azul">{h.classe}ª Classe</span>
                        <small className="prog-item__data">{formatarDataCurta(h.criadoEm)}</small>
                      </div>
                      <strong>{h.tema}</strong>
                      {h.subtema && <small>{h.subtema}</small>}
                    </div>
                    <div className="prog-item__nota">
                      <strong>{formatarNota20(h.nota20)} / 20</strong>
                      <small>{h.percentagem}% ({h.acertos}/{h.total})</small>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
