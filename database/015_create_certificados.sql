-- ============================================================
-- Plataforma de Cursos · Tabla: certificados
-- Motor: SQLite 3
--
-- Certificados emitidos al completar un curso. El PDF se
-- genera en el frontend (`certificateService`), pero aquí se
-- guarda el registro verificable con su código único.
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE certificados (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  inscripcion_id         INTEGER         NOT NULL,
  usuario_id             INTEGER         NOT NULL,
  curso_id               INTEGER         NOT NULL,

  codigo                 TEXT            NOT NULL,  -- código único de verificación
  nombre_completo        TEXT            NOT NULL,  -- nombre impreso en el certificado
  url                    TEXT,                      -- URL del PDF generado/almacenado

  fecha_emision          TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_creacion         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Un certificado por inscripción
  CONSTRAINT uq_certificados_inscripcion UNIQUE (inscripcion_id),
  CONSTRAINT uq_certificados_codigo UNIQUE (codigo),

  CONSTRAINT fk_certificados_inscripcion
    FOREIGN KEY (inscripcion_id) REFERENCES inscripciones (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT fk_certificados_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT fk_certificados_curso
    FOREIGN KEY (curso_id) REFERENCES cursos (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX idx_certificados_usuario
  ON certificados (usuario_id, fecha_emision);
CREATE INDEX idx_certificados_curso ON certificados (curso_id);
CREATE INDEX idx_certificados_fecha ON certificados (fecha_emision);

CREATE TRIGGER trg_certificados_fecha_actualizacion
AFTER UPDATE ON certificados
FOR EACH ROW
BEGIN
  UPDATE certificados
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
