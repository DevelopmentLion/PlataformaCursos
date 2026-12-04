-- ============================================================
-- Plataforma de Cursos · Tabla: cursos_guardados
-- Motor: SQLite 3
--
-- Reemplaza el arreglo `savedCourses` del frontend.
-- Cada fila indica que un usuario guardó un curso en su lista.
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE cursos_guardados (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  usuario_id             INTEGER         NOT NULL,
  curso_id               INTEGER         NOT NULL,

  fecha_guardado         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Un usuario no puede guardar dos veces el mismo curso
  CONSTRAINT uq_cursos_guardados_usuario_curso UNIQUE (usuario_id, curso_id),

  CONSTRAINT fk_cursos_guardados_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT fk_cursos_guardados_curso
    FOREIGN KEY (curso_id) REFERENCES cursos (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX idx_cursos_guardados_usuario ON cursos_guardados (usuario_id, fecha_guardado);
CREATE INDEX idx_cursos_guardados_curso ON cursos_guardados (curso_id);
