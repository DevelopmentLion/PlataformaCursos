-- ============================================================
-- Plataforma de Cursos · Tabla: resenas
-- Motor: SQLite 3
--
-- Reseñas y calificaciones de los alumnos sobre los cursos.
-- `cursos.rating` y `courses.reviewsCount` del frontend se
-- calculan agregando esta tabla:
--   AVG(calificacion) y COUNT(*)
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE resenas (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  usuario_id             INTEGER         NOT NULL,
  curso_id               INTEGER         NOT NULL,

  calificacion           INTEGER         NOT NULL
                                         CHECK (calificacion BETWEEN 1 AND 5),
  comentario             TEXT,

  -- Auditoría
  fecha_creacion         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  eliminado_en           TEXT,           -- NULL = vigente

  -- Un alumno solo puede reseñar una vez el mismo curso
  CONSTRAINT uq_resenas_usuario_curso UNIQUE (usuario_id, curso_id),

  CONSTRAINT fk_resenas_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT fk_resenas_curso
    FOREIGN KEY (curso_id) REFERENCES cursos (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX idx_resenas_curso ON resenas (curso_id, fecha_creacion);
CREATE INDEX idx_resenas_usuario ON resenas (usuario_id);
CREATE INDEX idx_resenas_calificacion ON resenas (curso_id, calificacion);

CREATE TRIGGER trg_resenas_fecha_actualizacion
AFTER UPDATE ON resenas
FOR EACH ROW
BEGIN
  UPDATE resenas
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
