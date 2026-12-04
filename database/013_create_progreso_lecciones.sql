-- ============================================================
-- Plataforma de Cursos · Tabla: progreso_lecciones
-- Motor: SQLite 3
--
-- Marca qué lecciones completó el alumno dentro de una
-- inscripción. Los triggers recalculan automáticamente
-- `inscripciones.progreso` (0-100) al insertar, actualizar
-- o eliminar filas.
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE progreso_lecciones (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  inscripcion_id         INTEGER         NOT NULL,
  leccion_id             INTEGER         NOT NULL,

  completado             INTEGER         NOT NULL DEFAULT 0
                                         CHECK (completado IN (0, 1)),
  fecha_completado       TEXT,

  -- Auditoría
  fecha_creacion         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Una sola fila por lección dentro de la inscripción
  CONSTRAINT uq_progreso_lecciones_inscripcion_leccion
    UNIQUE (inscripcion_id, leccion_id),

  CONSTRAINT fk_progreso_lecciones_inscripcion
    FOREIGN KEY (inscripcion_id) REFERENCES inscripciones (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT fk_progreso_lecciones_leccion
    FOREIGN KEY (leccion_id) REFERENCES lecciones (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX idx_progreso_lecciones_leccion
  ON progreso_lecciones (leccion_id);
CREATE INDEX idx_progreso_lecciones_inscripcion
  ON progreso_lecciones (inscripcion_id, completado);

-- SQLite no soporta ON UPDATE CURRENT_TIMESTAMP: se actualiza con un trigger
CREATE TRIGGER trg_progreso_lecciones_fecha_actualizacion
AFTER UPDATE ON progreso_lecciones
FOR EACH ROW
BEGIN
  UPDATE progreso_lecciones
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;

-- ------------------------------------------------------------
-- Recalcular el progreso de la inscripción (0-100)
-- Cuenta las lecciones vigentes del curso y las completadas.
-- ------------------------------------------------------------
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
