-- ============================================================
-- Plataforma de Cursos · Tabla: secciones
-- Motor: SQLite 3
--
-- Reemplaza el arreglo `sections` del curso.
-- La cantidad de lecciones (`lessonsCount`) no se guarda aquí:
-- se calcula contando las filas de `lecciones`.
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE secciones (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  curso_id               INTEGER         NOT NULL,
  titulo                 TEXT            NOT NULL,
  descripcion            TEXT,
  duracion               TEXT,
  orden                  INTEGER         NOT NULL DEFAULT 0,

  -- Auditoría y borrado lógico
  fecha_creacion         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  eliminado_en           TEXT,           -- NULL = vigente

  CONSTRAINT fk_secciones_curso
    FOREIGN KEY (curso_id) REFERENCES cursos (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX idx_secciones_curso ON secciones (curso_id, orden);

CREATE TRIGGER trg_secciones_fecha_actualizacion
AFTER UPDATE ON secciones
FOR EACH ROW
BEGIN
  UPDATE secciones
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
