-- ============================================================
-- Plataforma de Cursos · Migración 016
-- Detalles verificables de las constancias
--
-- Guarda la fotografía académica del curso al momento de emitir
-- el documento, para que el verificador público pueda mostrar
-- duración, modalidad, facilitador y contenido temático sin
-- depender de cambios posteriores en el curso.
-- ============================================================

PRAGMA foreign_keys = ON;

ALTER TABLE certificados ADD COLUMN duracion TEXT;
ALTER TABLE certificados ADD COLUMN modalidad TEXT NOT NULL DEFAULT 'En línea';
ALTER TABLE certificados ADD COLUMN facilitador TEXT;
ALTER TABLE certificados ADD COLUMN contenido_tematico TEXT; -- JSON array de temas
