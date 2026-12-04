-- ============================================================
-- Plataforma de Cursos · Tabla de perfil: alumnos
-- Motor: SQLite 3
--
-- La plataforma actual no guarda datos adicionales del alumno
-- fuera de su cuenta en `usuarios`. Sus cursos, cursos guardados
-- y progreso se manejan en tablas relacionales:
--   inscripciones      -> enrolledCourses / completedCourses
--   progreso_lecciones -> progress
--   cursos_guardados   -> savedCourses
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE alumnos (
  usuario_id             INTEGER         NOT NULL PRIMARY KEY,

  -- Auditoría del perfil
  fecha_creacion         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Al eliminar el usuario, se elimina su perfil de alumno
  CONSTRAINT fk_alumnos_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

-- SQLite no soporta ON UPDATE CURRENT_TIMESTAMP: se actualiza con un trigger
CREATE TRIGGER trg_alumnos_fecha_actualizacion
AFTER UPDATE ON alumnos
FOR EACH ROW
BEGIN
  UPDATE alumnos
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE usuario_id = OLD.usuario_id;
END;
