-- ============================================================
-- Plataforma de Cursos · Migración: ponderación del curso
-- Motor: SQLite 3 (Cloudflare D1)
--
-- Cada sección tiene un peso sobre el curso (suma 100%) y cada
-- lección tiene un peso dentro de su sección (suma 100%).
-- El peso real de una lección en el curso es:
--
--   seccion.porcentaje * leccion.porcentaje / 100
--
-- El relleno inicial conserva el progreso actual: reparte el peso
-- de cada sección según su cantidad de lecciones y el de cada
-- lección en partes iguales. Así, mientras el docente no edite la
-- ponderación, cada lección sigue valiendo lo mismo que antes.
-- ============================================================

PRAGMA foreign_keys = ON;

ALTER TABLE secciones
  ADD COLUMN porcentaje REAL NOT NULL DEFAULT 0
  CHECK (porcentaje >= 0 AND porcentaje <= 100);

ALTER TABLE lecciones
  ADD COLUMN porcentaje REAL NOT NULL DEFAULT 0
  CHECK (porcentaje >= 0 AND porcentaje <= 100);

-- ------------------------------------------------------------
-- Peso inicial de cada sección: proporcional a sus lecciones
-- activas dentro del total de lecciones activas del curso.
-- ------------------------------------------------------------
UPDATE secciones
SET porcentaje = CASE
  WHEN (
    SELECT COUNT(*)
    FROM lecciones l
    INNER JOIN secciones s ON s.id = l.seccion_id
    WHERE s.curso_id = secciones.curso_id
      AND s.eliminado_en IS NULL
      AND l.eliminado_en IS NULL
  ) = 0 THEN 0
  ELSE ROUND(
    100.0 * (
      SELECT COUNT(*)
      FROM lecciones l
      WHERE l.seccion_id = secciones.id
        AND l.eliminado_en IS NULL
    ) / (
      SELECT COUNT(*)
      FROM lecciones l
      INNER JOIN secciones s ON s.id = l.seccion_id
      WHERE s.curso_id = secciones.curso_id
        AND s.eliminado_en IS NULL
        AND l.eliminado_en IS NULL
    ),
    2
  )
END
WHERE eliminado_en IS NULL;

-- Ajusta la última sección con lecciones para que el curso sume 100%.
UPDATE secciones
SET porcentaje = ROUND(
  porcentaje + (
    100.0 - (
      SELECT COALESCE(SUM(s2.porcentaje), 0)
      FROM secciones s2
      WHERE s2.curso_id = secciones.curso_id
        AND s2.eliminado_en IS NULL
    )
  ),
  2
)
WHERE eliminado_en IS NULL
  AND id = (
    SELECT MAX(s3.id)
    FROM secciones s3
    WHERE s3.curso_id = secciones.curso_id
      AND s3.eliminado_en IS NULL
      AND EXISTS (
        SELECT 1
        FROM lecciones l3
        WHERE l3.seccion_id = s3.id
          AND l3.eliminado_en IS NULL
      )
  )
  AND EXISTS (
    SELECT 1
    FROM lecciones l4
    WHERE l4.seccion_id = secciones.id
      AND l4.eliminado_en IS NULL
  );

-- ------------------------------------------------------------
-- Peso inicial de cada lección dentro de su sección.
-- ------------------------------------------------------------
UPDATE lecciones
SET porcentaje = CASE
  WHEN (
    SELECT COUNT(*)
    FROM lecciones l
    WHERE l.seccion_id = lecciones.seccion_id
      AND l.eliminado_en IS NULL
  ) = 0 THEN 0
  ELSE ROUND(
    100.0 / (
      SELECT COUNT(*)
      FROM lecciones l
      WHERE l.seccion_id = lecciones.seccion_id
        AND l.eliminado_en IS NULL
    ),
    2
  )
END
WHERE eliminado_en IS NULL;

-- Ajusta la última lección de cada sección para que sume 100%.
UPDATE lecciones
SET porcentaje = ROUND(
  porcentaje + (
    100.0 - (
      SELECT COALESCE(SUM(l2.porcentaje), 0)
      FROM lecciones l2
      WHERE l2.seccion_id = lecciones.seccion_id
        AND l2.eliminado_en IS NULL
    )
  ),
  2
)
WHERE eliminado_en IS NULL
  AND id = (
    SELECT MAX(l3.id)
    FROM lecciones l3
    WHERE l3.seccion_id = lecciones.seccion_id
      AND l3.eliminado_en IS NULL
  )
  AND EXISTS (
    SELECT 1
    FROM secciones s
    WHERE s.id = lecciones.seccion_id
      AND s.eliminado_en IS NULL
  );

-- ------------------------------------------------------------
-- Recalcular `inscripciones.progreso` con la suma ponderada.
-- ------------------------------------------------------------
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
      WHEN SUM(CASE WHEN pl.completado = 1 THEN 1 ELSE 0 END) = COUNT(l.id)
        THEN 100
      ELSE MIN(
        99,
        CAST(
          ROUND(
            COALESCE(
              SUM(
                CASE
                  WHEN pl.completado = 1
                    THEN s.porcentaje * l.porcentaje / 100.0
                  ELSE 0
                END
              ),
              0
            )
          ) AS INTEGER
        )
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
      AND s.eliminado_en IS NULL
      AND l.eliminado_en IS NULL
  )
  WHERE id = NEW.inscripcion_id;

  UPDATE inscripciones
  SET estado = CASE
        WHEN (
          SELECT CASE
            WHEN COUNT(l.id) > 0
              AND SUM(CASE WHEN pl.completado = 1 THEN 1 ELSE 0 END) = COUNT(l.id)
              THEN 1
            ELSE 0
          END
          FROM lecciones l
          INNER JOIN secciones s ON s.id = l.seccion_id
          LEFT JOIN progreso_lecciones pl
            ON pl.leccion_id = l.id
           AND pl.inscripcion_id = NEW.inscripcion_id
          WHERE s.curso_id = (
            SELECT curso_id FROM inscripciones WHERE id = NEW.inscripcion_id
          )
            AND s.eliminado_en IS NULL
            AND l.eliminado_en IS NULL
        ) = 1 THEN 'completada'
        WHEN estado = 'cancelada' THEN 'cancelada'
        ELSE 'activa'
      END,
      fecha_completado = CASE
        WHEN (
          SELECT CASE
            WHEN COUNT(l.id) > 0
              AND SUM(CASE WHEN pl.completado = 1 THEN 1 ELSE 0 END) = COUNT(l.id)
              THEN 1
            ELSE 0
          END
          FROM lecciones l
          INNER JOIN secciones s ON s.id = l.seccion_id
          LEFT JOIN progreso_lecciones pl
            ON pl.leccion_id = l.id
           AND pl.inscripcion_id = NEW.inscripcion_id
          WHERE s.curso_id = (
            SELECT curso_id FROM inscripciones WHERE id = NEW.inscripcion_id
          )
            AND s.eliminado_en IS NULL
            AND l.eliminado_en IS NULL
        ) = 1 THEN COALESCE(fecha_completado, CURRENT_TIMESTAMP)
        ELSE NULL
      END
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
      WHEN SUM(CASE WHEN pl.completado = 1 THEN 1 ELSE 0 END) = COUNT(l.id)
        THEN 100
      ELSE MIN(
        99,
        CAST(
          ROUND(
            COALESCE(
              SUM(
                CASE
                  WHEN pl.completado = 1
                    THEN s.porcentaje * l.porcentaje / 100.0
                  ELSE 0
                END
              ),
              0
            )
          ) AS INTEGER
        )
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
      AND s.eliminado_en IS NULL
      AND l.eliminado_en IS NULL
  )
  WHERE id = NEW.inscripcion_id;

  UPDATE inscripciones
  SET estado = CASE
        WHEN (
          SELECT CASE
            WHEN COUNT(l.id) > 0
              AND SUM(CASE WHEN pl.completado = 1 THEN 1 ELSE 0 END) = COUNT(l.id)
              THEN 1
            ELSE 0
          END
          FROM lecciones l
          INNER JOIN secciones s ON s.id = l.seccion_id
          LEFT JOIN progreso_lecciones pl
            ON pl.leccion_id = l.id
           AND pl.inscripcion_id = NEW.inscripcion_id
          WHERE s.curso_id = (
            SELECT curso_id FROM inscripciones WHERE id = NEW.inscripcion_id
          )
            AND s.eliminado_en IS NULL
            AND l.eliminado_en IS NULL
        ) = 1 THEN 'completada'
        WHEN estado = 'cancelada' THEN 'cancelada'
        ELSE 'activa'
      END,
      fecha_completado = CASE
        WHEN (
          SELECT CASE
            WHEN COUNT(l.id) > 0
              AND SUM(CASE WHEN pl.completado = 1 THEN 1 ELSE 0 END) = COUNT(l.id)
              THEN 1
            ELSE 0
          END
          FROM lecciones l
          INNER JOIN secciones s ON s.id = l.seccion_id
          LEFT JOIN progreso_lecciones pl
            ON pl.leccion_id = l.id
           AND pl.inscripcion_id = NEW.inscripcion_id
          WHERE s.curso_id = (
            SELECT curso_id FROM inscripciones WHERE id = NEW.inscripcion_id
          )
            AND s.eliminado_en IS NULL
            AND l.eliminado_en IS NULL
        ) = 1 THEN COALESCE(fecha_completado, CURRENT_TIMESTAMP)
        ELSE NULL
      END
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
      WHEN SUM(CASE WHEN pl.completado = 1 THEN 1 ELSE 0 END) = COUNT(l.id)
        THEN 100
      ELSE MIN(
        99,
        CAST(
          ROUND(
            COALESCE(
              SUM(
                CASE
                  WHEN pl.completado = 1
                    THEN s.porcentaje * l.porcentaje / 100.0
                  ELSE 0
                END
              ),
              0
            )
          ) AS INTEGER
        )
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
      AND s.eliminado_en IS NULL
      AND l.eliminado_en IS NULL
  )
  WHERE id = OLD.inscripcion_id;

  UPDATE inscripciones
  SET estado = CASE
        WHEN (
          SELECT CASE
            WHEN COUNT(l.id) > 0
              AND SUM(CASE WHEN pl.completado = 1 THEN 1 ELSE 0 END) = COUNT(l.id)
              THEN 1
            ELSE 0
          END
          FROM lecciones l
          INNER JOIN secciones s ON s.id = l.seccion_id
          LEFT JOIN progreso_lecciones pl
            ON pl.leccion_id = l.id
           AND pl.inscripcion_id = OLD.inscripcion_id
          WHERE s.curso_id = (
            SELECT curso_id FROM inscripciones WHERE id = OLD.inscripcion_id
          )
            AND s.eliminado_en IS NULL
            AND l.eliminado_en IS NULL
        ) = 1 THEN 'completada'
        WHEN estado = 'cancelada' THEN 'cancelada'
        ELSE 'activa'
      END,
      fecha_completado = CASE
        WHEN (
          SELECT CASE
            WHEN COUNT(l.id) > 0
              AND SUM(CASE WHEN pl.completado = 1 THEN 1 ELSE 0 END) = COUNT(l.id)
              THEN 1
            ELSE 0
          END
          FROM lecciones l
          INNER JOIN secciones s ON s.id = l.seccion_id
          LEFT JOIN progreso_lecciones pl
            ON pl.leccion_id = l.id
           AND pl.inscripcion_id = OLD.inscripcion_id
          WHERE s.curso_id = (
            SELECT curso_id FROM inscripciones WHERE id = OLD.inscripcion_id
          )
            AND s.eliminado_en IS NULL
            AND l.eliminado_en IS NULL
        ) = 1 THEN COALESCE(fecha_completado, CURRENT_TIMESTAMP)
        ELSE NULL
      END
  WHERE id = OLD.inscripcion_id;
END;
