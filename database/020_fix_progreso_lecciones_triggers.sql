-- ============================================================
-- Plataforma de Cursos · Corrección de triggers de progreso
-- Motor: SQLite 3 (Cloudflare D1)
--
-- La base remota tenía una versión de estos triggers que
-- referenciaba `pl.eliminado_en`, columna que no existe en
-- `progreso_lecciones` (solo existe en `lecciones`). Eso hacía
-- fallar cualquier cambio de esquema que forzara recompilar los
-- triggers.
--
-- Se recrean con la definición correcta de
-- `database/013_create_progreso_lecciones.sql`.
-- ============================================================

PRAGMA foreign_keys = ON;

DROP TRIGGER IF EXISTS trg_progreso_lecciones_insert;
DROP TRIGGER IF EXISTS trg_progreso_lecciones_update;
DROP TRIGGER IF EXISTS trg_progreso_lecciones_delete;

CREATE TRIGGER trg_progreso_lecciones_insert
AFTER INSERT ON progreso_lecciones
FOR EACH ROW
BEGIN
  UPDATE inscripciones
  SET progreso = (
    SELECT CASE
      WHEN COUNT(l.id) = 0 THEN 0
      ELSE CAST(
        ROUND(
          100.0 * SUM(
            CASE
              WHEN pl.completado = 1 THEN 1
              ELSE 0
            END
          ) / COUNT(l.id)
        ) AS INTEGER
      )
    END
    FROM lecciones l
    INNER JOIN secciones s ON s.id = l.seccion_id
    LEFT JOIN progreso_lecciones pl
      ON pl.leccion_id = l.id
     AND pl.inscripcion_id = NEW.inscripcion_id
    WHERE s.curso_id = (
      SELECT curso_id FROM inscripciones WHERE id = NEW.inscripcion_id
    )
      AND l.eliminado_en IS NULL
  )
  WHERE id = NEW.inscripcion_id;
END;

CREATE TRIGGER trg_progreso_lecciones_update
AFTER UPDATE ON progreso_lecciones
FOR EACH ROW
BEGIN
  UPDATE inscripciones
  SET progreso = (
    SELECT CASE
      WHEN COUNT(l.id) = 0 THEN 0
      ELSE CAST(
        ROUND(
          100.0 * SUM(
            CASE
              WHEN pl.completado = 1 THEN 1
              ELSE 0
            END
          ) / COUNT(l.id)
        ) AS INTEGER
      )
    END
    FROM lecciones l
    INNER JOIN secciones s ON s.id = l.seccion_id
    LEFT JOIN progreso_lecciones pl
      ON pl.leccion_id = l.id
     AND pl.inscripcion_id = NEW.inscripcion_id
    WHERE s.curso_id = (
      SELECT curso_id FROM inscripciones WHERE id = NEW.inscripcion_id
    )
      AND l.eliminado_en IS NULL
  )
  WHERE id = NEW.inscripcion_id;
END;

CREATE TRIGGER trg_progreso_lecciones_delete
AFTER DELETE ON progreso_lecciones
FOR EACH ROW
BEGIN
  UPDATE inscripciones
  SET progreso = (
    SELECT CASE
      WHEN COUNT(l.id) = 0 THEN 0
      ELSE CAST(
        ROUND(
          100.0 * SUM(
            CASE
              WHEN pl.completado = 1 THEN 1
              ELSE 0
            END
          ) / COUNT(l.id)
        ) AS INTEGER
      )
    END
    FROM lecciones l
    INNER JOIN secciones s ON s.id = l.seccion_id
    LEFT JOIN progreso_lecciones pl
      ON pl.leccion_id = l.id
     AND pl.inscripcion_id = OLD.inscripcion_id
    WHERE s.curso_id = (
      SELECT curso_id FROM inscripciones WHERE id = OLD.inscripcion_id
    )
      AND l.eliminado_en IS NULL
  )
  WHERE id = OLD.inscripcion_id;
END;
