-- ============================================================
-- Plataforma de Cursos · Tabla: objetivos_curso
-- Motor: SQLite 3
--
-- Reemplaza el arreglo `learningObjectives` del curso.
-- Cada fila es un objetivo de aprendizaje mostrado en la
-- página de detalle del curso.
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE objetivos_curso (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  curso_id               INTEGER         NOT NULL,
  descripcion            TEXT            NOT NULL,
  orden                  INTEGER         NOT NULL DEFAULT 0,

  -- Auditoría
  fecha_creacion         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_objetivos_curso_curso
    FOREIGN KEY (curso_id) REFERENCES cursos (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX idx_objetivos_curso_curso ON objetivos_curso (curso_id, orden);

CREATE TRIGGER trg_objetivos_curso_fecha_actualizacion
AFTER UPDATE ON objetivos_curso
FOR EACH ROW
BEGIN
  UPDATE objetivos_curso
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
