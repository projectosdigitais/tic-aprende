-- =====================================================================
-- TIC-APRENDE — Esquema da base de dados de CONTEÚDOS (Cloudflare D1)
-- Dados de utilizadores ficam no Firebase (Firestore), NÃO aqui.
-- =====================================================================

CREATE TABLE IF NOT EXISTS classes (
  id          INTEGER PRIMARY KEY CHECK (id BETWEEN 7 AND 12),
  nome        TEXT    NOT NULL,
  descricao   TEXT    NOT NULL DEFAULT '',
  ordem       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS unidades (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  classe_id   INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  titulo      TEXT    NOT NULL,
  descricao   TEXT    NOT NULL DEFAULT '',
  ordem       INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_unidades_classe ON unidades (classe_id, ordem);

CREATE TABLE IF NOT EXISTS licoes (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  unidade_id     INTEGER NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  slug           TEXT    NOT NULL UNIQUE,
  titulo         TEXT    NOT NULL,
  resumo         TEXT    NOT NULL DEFAULT '',
  conteudo       TEXT    NOT NULL DEFAULT '',
  duracao_min    INTEGER NOT NULL DEFAULT 10,
  ordem          INTEGER NOT NULL DEFAULT 0,
  publicado      INTEGER NOT NULL DEFAULT 1 CHECK (publicado IN (0, 1)),
  criado_em      TEXT    NOT NULL DEFAULT (datetime('now')),
  actualizado_em TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_licoes_unidade ON licoes (unidade_id, ordem);

CREATE TABLE IF NOT EXISTS exercicios (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  classe_id    INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  unidade_id   INTEGER REFERENCES unidades(id) ON DELETE SET NULL,
  titulo       TEXT    NOT NULL,
  descricao    TEXT    NOT NULL DEFAULT '',
  dificuldade  TEXT    NOT NULL DEFAULT 'facil' CHECK (dificuldade IN ('facil', 'medio', 'dificil')),
  ordem        INTEGER NOT NULL DEFAULT 0,
  publicado    INTEGER NOT NULL DEFAULT 1 CHECK (publicado IN (0, 1))
);
CREATE INDEX IF NOT EXISTS idx_exercicios_classe ON exercicios (classe_id, ordem);

CREATE TABLE IF NOT EXISTS perguntas (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  exercicio_id  INTEGER NOT NULL REFERENCES exercicios(id) ON DELETE CASCADE,
  enunciado     TEXT    NOT NULL,
  explicacao    TEXT    NOT NULL DEFAULT '',
  ordem         INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_perguntas_exercicio ON perguntas (exercicio_id, ordem);

CREATE TABLE IF NOT EXISTS opcoes (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  pergunta_id  INTEGER NOT NULL REFERENCES perguntas(id) ON DELETE CASCADE,
  texto        TEXT    NOT NULL,
  correta      INTEGER NOT NULL DEFAULT 0 CHECK (correta IN (0, 1)),
  ordem        INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_opcoes_pergunta ON opcoes (pergunta_id, ordem);

CREATE TABLE IF NOT EXISTS livros (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  classe_id     INTEGER REFERENCES classes(id) ON DELETE SET NULL, -- NULL = livro geral
  titulo        TEXT    NOT NULL,
  autor         TEXT    NOT NULL DEFAULT '',
  descricao     TEXT    NOT NULL DEFAULT '',
  capa_url      TEXT,
  ficheiro_url  TEXT,
  ordem         INTEGER NOT NULL DEFAULT 0,
  publicado     INTEGER NOT NULL DEFAULT 1 CHECK (publicado IN (0, 1))
);
CREATE INDEX IF NOT EXISTS idx_livros_classe ON livros (classe_id, ordem);

-- Páginas institucionais: sobre, termos, doar
CREATE TABLE IF NOT EXISTS paginas (
  slug            TEXT PRIMARY KEY,
  titulo          TEXT NOT NULL,
  conteudo        TEXT NOT NULL DEFAULT '',
  actualizado_em  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Contactos exibidos no botão "Contactos" do dashboard
CREATE TABLE IF NOT EXISTS contactos (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo    TEXT    NOT NULL CHECK (tipo IN ('whatsapp', 'email', 'sms')),
  valor   TEXT    NOT NULL,
  rotulo  TEXT    NOT NULL DEFAULT '',
  ordem   INTEGER NOT NULL DEFAULT 0,
  activo  INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1))
);

-- Textos configuráveis do site (subtítulo, slogan, textos da página inicial…)
CREATE TABLE IF NOT EXISTS configuracoes (
  chave  TEXT PRIMARY KEY,
  valor  TEXT NOT NULL
);
