-- ============================================================
-- Plataforma de Cursos · Tabla: cursos
-- Motor: SQLite 3
--
-- Versión inicial basada en los campos que ya usa la plataforma.
-- Las secciones, lecciones y objetivos de aprendizaje se pueden
-- normalizar después en tablas propias.
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE cursos (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  -- Información del curso
  titulo                 TEXT            NOT NULL,
  descripcion            TEXT            NOT NULL,
  descripcion_larga      TEXT,
  portada_url            TEXT,

  -- Instructor responsable
  instructor_id          INTEGER         NOT NULL,

  -- Datos comerciales y académicos
  precio                 REAL            NOT NULL DEFAULT 0 CHECK (precio >= 0),
  nivel                  TEXT            NOT NULL DEFAULT 'Beginner'
                                         CHECK (nivel IN ('Beginner', 'Intermediate', 'Advanced')),
  categoria              TEXT,
  idioma                 TEXT            NOT NULL DEFAULT 'Español',
  duracion               TEXT,
  bestseller             INTEGER         NOT NULL DEFAULT 0 CHECK (bestseller IN (0, 1)),

  -- Estado y auditoría
  estado                 TEXT            NOT NULL DEFAULT 'publicado'
                                         CHECK (estado IN ('borrador', 'publicado', 'archivado')),
  fecha_creacion         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  eliminado_en           TEXT,           -- NULL = vigente (borrado lógico)

  -- Un instructor no se puede eliminar si todavía tiene cursos
  CONSTRAINT fk_cursos_instructor
    FOREIGN KEY (instructor_id) REFERENCES usuarios (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
);

CREATE INDEX idx_cursos_instructor ON cursos (instructor_id);
CREATE INDEX idx_cursos_estado ON cursos (estado);
CREATE INDEX idx_cursos_categoria ON cursos (categoria);
CREATE INDEX idx_cursos_fecha_creacion ON cursos (fecha_creacion);

-- SQLite no soporta ON UPDATE CURRENT_TIMESTAMP: se actualiza con un trigger
CREATE TRIGGER trg_cursos_fecha_actualizacion
AFTER UPDATE ON cursos
FOR EACH ROW
BEGIN
  UPDATE cursos
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
