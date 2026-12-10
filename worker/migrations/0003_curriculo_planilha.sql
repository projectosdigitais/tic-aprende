-- =====================================================================
-- TIC-APRENDE — Suporte completo ao currículo oficial (Trimestres,
-- Unidades Temáticas, Temas, Subtemas, Objectivos, Sugestões e V/F)
-- =====================================================================

ALTER TABLE unidades ADD COLUMN trimestre TEXT NOT NULL DEFAULT '1º Trimestre';
ALTER TABLE unidades ADD COLUMN numero INTEGER NOT NULL DEFAULT 1;

ALTER TABLE licoes ADD COLUMN disciplina TEXT NOT NULL DEFAULT 'TIC';
ALTER TABLE licoes ADD COLUMN trimestre TEXT NOT NULL DEFAULT '1º Trimestre';
ALTER TABLE licoes ADD COLUMN tema TEXT NOT NULL DEFAULT '';
ALTER TABLE licoes ADD COLUMN subtema TEXT NOT NULL DEFAULT '';
ALTER TABLE licoes ADD COLUMN objectivos TEXT NOT NULL DEFAULT '';
ALTER TABLE licoes ADD COLUMN sugestoes TEXT NOT NULL DEFAULT '';

ALTER TABLE exercicios ADD COLUMN trimestre TEXT NOT NULL DEFAULT '1º Trimestre';
ALTER TABLE perguntas ADD COLUMN tipo TEXT NOT NULL DEFAULT 'multipla';

-- Actualizar email de contacto oficial
UPDATE contactos SET valor = 'projectosdigitais08@gmail.com' WHERE tipo = 'email';
