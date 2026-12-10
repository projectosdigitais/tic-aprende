-- =====================================================================
-- TIC-APRENDE — Esquema Limpo do D1 (Espelho Exacto da Planilha)
-- Apenas as 6 tabelas de classe (classe_7 .. classe_12) + livros.
-- Contactos, Sobre, Termos e Configurações vivem inline no Frontend.
-- =====================================================================

CREATE TABLE IF NOT EXISTS classe_7 (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  classe                   INTEGER NOT NULL DEFAULT 7,
  disciplina               TEXT    NOT NULL DEFAULT 'TIC',
  trimestre                TEXT    NOT NULL,
  numero_unidade_tematica  INTEGER NOT NULL,
  unidade_titulo           TEXT    NOT NULL DEFAULT '',
  tema                     TEXT    NOT NULL,
  subtema                  TEXT    NOT NULL,
  conteudos                TEXT    NOT NULL,
  resumo                   TEXT    NOT NULL,
  objectivos               TEXT    NOT NULL,
  perguntas                TEXT    NOT NULL,
  opcoes                   TEXT    NOT NULL,
  respostas                TEXT    NOT NULL,
  explicacao               TEXT    NOT NULL,
  sugestoes                TEXT    NOT NULL DEFAULT '',
  ordem                    INTEGER NOT NULL DEFAULT 0,
  actualizado_em           TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_c7_cascata ON classe_7 (numero_unidade_tematica, tema, ordem);

CREATE TABLE IF NOT EXISTS classe_8 (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  classe                   INTEGER NOT NULL DEFAULT 8,
  disciplina               TEXT    NOT NULL DEFAULT 'TIC',
  trimestre                TEXT    NOT NULL,
  numero_unidade_tematica  INTEGER NOT NULL,
  unidade_titulo           TEXT    NOT NULL DEFAULT '',
  tema                     TEXT    NOT NULL,
  subtema                  TEXT    NOT NULL,
  conteudos                TEXT    NOT NULL,
  resumo                   TEXT    NOT NULL,
  objectivos               TEXT    NOT NULL,
  perguntas                TEXT    NOT NULL,
  opcoes                   TEXT    NOT NULL,
  respostas                TEXT    NOT NULL,
  explicacao               TEXT    NOT NULL,
  sugestoes                TEXT    NOT NULL DEFAULT '',
  ordem                    INTEGER NOT NULL DEFAULT 0,
  actualizado_em           TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_c8_cascata ON classe_8 (numero_unidade_tematica, tema, ordem);

CREATE TABLE IF NOT EXISTS classe_9 (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  classe                   INTEGER NOT NULL DEFAULT 9,
  disciplina               TEXT    NOT NULL DEFAULT 'TIC',
  trimestre                TEXT    NOT NULL,
  numero_unidade_tematica  INTEGER NOT NULL,
  unidade_titulo           TEXT    NOT NULL DEFAULT '',
  tema                     TEXT    NOT NULL,
  subtema                  TEXT    NOT NULL,
  conteudos                TEXT    NOT NULL,
  resumo                   TEXT    NOT NULL,
  objectivos               TEXT    NOT NULL,
  perguntas                TEXT    NOT NULL,
  opcoes                   TEXT    NOT NULL,
  respostas                TEXT    NOT NULL,
  explicacao               TEXT    NOT NULL,
  sugestoes                TEXT    NOT NULL DEFAULT '',
  ordem                    INTEGER NOT NULL DEFAULT 0,
  actualizado_em           TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_c9_cascata ON classe_9 (numero_unidade_tematica, tema, ordem);

CREATE TABLE IF NOT EXISTS classe_10 (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  classe                   INTEGER NOT NULL DEFAULT 10,
  disciplina               TEXT    NOT NULL DEFAULT 'TIC',
  trimestre                TEXT    NOT NULL,
  numero_unidade_tematica  INTEGER NOT NULL,
  unidade_titulo           TEXT    NOT NULL DEFAULT '',
  tema                     TEXT    NOT NULL,
  subtema                  TEXT    NOT NULL,
  conteudos                TEXT    NOT NULL,
  resumo                   TEXT    NOT NULL,
  objectivos               TEXT    NOT NULL,
  perguntas                TEXT    NOT NULL,
  opcoes                   TEXT    NOT NULL,
  respostas                TEXT    NOT NULL,
  explicacao               TEXT    NOT NULL,
  sugestoes                TEXT    NOT NULL DEFAULT '',
  ordem                    INTEGER NOT NULL DEFAULT 0,
  actualizado_em           TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_c10_cascata ON classe_10 (numero_unidade_tematica, tema, ordem);

CREATE TABLE IF NOT EXISTS classe_11 (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  classe                   INTEGER NOT NULL DEFAULT 11,
  disciplina               TEXT    NOT NULL DEFAULT 'TIC',
  trimestre                TEXT    NOT NULL,
  numero_unidade_tematica  INTEGER NOT NULL,
  unidade_titulo           TEXT    NOT NULL DEFAULT '',
  tema                     TEXT    NOT NULL,
  subtema                  TEXT    NOT NULL,
  conteudos                TEXT    NOT NULL,
  resumo                   TEXT    NOT NULL,
  objectivos               TEXT    NOT NULL,
  perguntas                TEXT    NOT NULL,
  opcoes                   TEXT    NOT NULL,
  respostas                TEXT    NOT NULL,
  explicacao               TEXT    NOT NULL,
  sugestoes                TEXT    NOT NULL DEFAULT '',
  ordem                    INTEGER NOT NULL DEFAULT 0,
  actualizado_em           TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_c11_cascata ON classe_11 (numero_unidade_tematica, tema, ordem);

CREATE TABLE IF NOT EXISTS classe_12 (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  classe                   INTEGER NOT NULL DEFAULT 12,
  disciplina               TEXT    NOT NULL DEFAULT 'TIC',
  trimestre                TEXT    NOT NULL,
  numero_unidade_tematica  INTEGER NOT NULL,
  unidade_titulo           TEXT    NOT NULL DEFAULT '',
  tema                     TEXT    NOT NULL,
  subtema                  TEXT    NOT NULL,
  conteudos                TEXT    NOT NULL,
  resumo                   TEXT    NOT NULL,
  objectivos               TEXT    NOT NULL,
  perguntas                TEXT    NOT NULL,
  opcoes                   TEXT    NOT NULL,
  respostas                TEXT    NOT NULL,
  explicacao               TEXT    NOT NULL,
  sugestoes                TEXT    NOT NULL DEFAULT '',
  ordem                    INTEGER NOT NULL DEFAULT 0,
  actualizado_em           TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_c12_cascata ON classe_12 (numero_unidade_tematica, tema, ordem);

CREATE TABLE IF NOT EXISTS livros (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  classe        INTEGER,
  titulo        TEXT    NOT NULL,
  autor         TEXT    NOT NULL DEFAULT 'TIC-APRENDE',
  descricao     TEXT    NOT NULL DEFAULT '',
  capa_url      TEXT,
  ficheiro_url  TEXT,
  ordem         INTEGER NOT NULL DEFAULT 0,
  publicado     INTEGER NOT NULL DEFAULT 1 CHECK (publicado IN (0, 1))
);

INSERT OR IGNORE INTO livros (id, classe, titulo, autor, descricao, ordem) VALUES
  (1, 7,  'Manual de TIC — 7ª Classe',  'INDE / TIC-APRENDE', 'Manual digital de apoio para o 1º Ciclo (7ª Classe).', 1),
  (2, 8,  'Manual de TIC — 8ª Classe',  'INDE / TIC-APRENDE', 'Manual digital de apoio para o 1º Ciclo (8ª Classe).', 2),
  (3, 9,  'Manual de TIC — 9ª Classe',  'INDE / TIC-APRENDE', 'Manual digital de apoio para o 1º Ciclo (9ª Classe).', 3),
  (4, 10, 'Manual de TIC — 10ª Classe', 'INDE / TIC-APRENDE', 'Manual digital de apoio para o 2º Ciclo (10ª Classe).', 4),
  (5, 11, 'Manual de TIC — 11ª Classe', 'INDE / TIC-APRENDE', 'Manual digital de apoio para o 2º Ciclo (11ª Classe).', 5),
  (6, 12, 'Manual de TIC — 12ª Classe', 'INDE / TIC-APRENDE', 'Manual digital de apoio para o 2º Ciclo (12ª Classe).', 6),
  (7, NULL, 'Guia Prático de Cibersegurança Escolar', 'TIC-APRENDE', 'Boas práticas de segurança digital para estudantes e professores.', 7);
