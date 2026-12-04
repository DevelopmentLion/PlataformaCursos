-- ============================================================
-- Plataforma de Cursos · Tabla de perfil: instructores
-- Motor: SQLite 3
--
-- Complementa a `usuarios` con los datos académicos y
-- profesionales que usa `InstructorProfile.tsx`.
--
-- Los campos multivalor se guardan como JSON en TEXT:
--   idiomas        -> ["Español", "Inglés"]
--   certificaciones -> ["AWS", "Scrum Master"]
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE instructores (
  usuario_id             INTEGER         NOT NULL PRIMARY KEY,

  -- Perfil académico y profesional
  titulo_academico       TEXT,
  especializacion        TEXT,
  institucion            TEXT,
  grado                  TEXT,
  experiencia            TEXT,
  biografia              TEXT,
  linkedin               TEXT,
  sitio_web              TEXT,
  telefono               TEXT,
  ubicacion              TEXT,

  -- Listas en formato JSON (TEXT)
  idiomas                TEXT,
  certificaciones        TEXT,

  -- Auditoría
  fecha_creacion         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Al eliminar el usuario, se elimina su perfil de instructor
  CONSTRAINT fk_instructores_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX idx_instructores_especializacion
  ON instructores (especializacion);

-- SQLite no soporta ON UPDATE CURRENT_TIMESTAMP: se actualiza con un trigger
CREATE TRIGGER trg_instructores_fecha_actualizacion
AFTER UPDATE ON instructores
FOR EACH ROW
BEGIN
  UPDATE instructores
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE usuario_id = OLD.usuario_id;
END;
