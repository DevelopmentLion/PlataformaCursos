-- ============================================================
-- 17. Datos adicionales para constancias
--
-- Ejecutar solo sobre bases creadas antes de estas columnas.
-- En una base nueva, database/schema.sql ya las incluye.
-- ============================================================

ALTER TABLE cursos
ADD COLUMN modalidad TEXT NOT NULL DEFAULT 'En línea';

ALTER TABLE certificados
ADD COLUMN curso_titulo TEXT;

UPDATE certificados
SET curso_titulo = (
  SELECT titulo
  FROM cursos
  WHERE cursos.id = certificados.curso_id
)
WHERE curso_titulo IS NULL;
