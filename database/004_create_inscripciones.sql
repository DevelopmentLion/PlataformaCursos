-- ============================================================
-- Plataforma de Cursos · Tabla: inscripciones
-- Motor: SQLite 3
--
-- Representa la relación entre un alumno y un curso.
-- Reemplaza los campos del frontend:
--   enrolledCourses  -> filas con estado 'activa'
--   completedCourses -> filas con estado 'completada'
--   progress         -> columna progreso (0 a 100)
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE inscripciones (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  usuario_id             INTEGER         NOT NULL,
  curso_id               INTEGER         NOT NULL,

  -- Estado y avance
  estado                 TEXT            NOT NULL DEFAULT 'activa'
                                         CHECK (estado IN ('activa', 'completada', 'cancelada')),
  progreso               INTEGER         NOT NULL DEFAULT 0
                                         CHECK (progreso BETWEEN 0 AND 100),

  -- Fechas
  fecha_inscripcion      TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_completado       TEXT,
  ultimo_acceso          TEXT,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Un alumno no puede inscribirse dos veces al mismo curso
  CONSTRAINT uq_inscripciones_usuario_curso UNIQUE (usuario_id, curso_id),

  CONSTRAINT fk_inscripciones_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT fk_inscripciones_curso
    FOREIGN KEY (curso_id) REFERENCES cursos (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

-- Consultas por curso y por estado
CREATE INDEX idx_inscripciones_curso ON inscripciones (curso_id);
CREATE INDEX idx_inscripciones_estado ON inscripciones (estado);
CREATE INDEX idx_inscripciones_usuario_fecha
  ON inscripciones (usuario_id, fecha_inscripcion);

-- SQLite no soporta ON UPDATE CURRENT_TIMESTAMP: se actualiza con un trigger
CREATE TRIGGER trg_inscripciones_fecha_actualizacion
AFTER UPDATE ON inscripciones
FOR EACH ROW
BEGIN
  UPDATE inscripciones
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
