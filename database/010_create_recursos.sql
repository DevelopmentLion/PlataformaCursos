-- ============================================================
-- Plataforma de Cursos · Tabla: recursos
-- Motor: SQLite 3
--
-- Reemplaza el servicio `resourceService` del frontend.
-- Un recurso puede ser global o estar asociado a un curso.
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE recursos (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  curso_id               INTEGER,        -- NULL = recurso global
  subido_por             INTEGER         NOT NULL,

  tipo                   TEXT            NOT NULL
                                         CHECK (tipo IN ('video', 'pdf', 'image', 'file')),
  titulo                 TEXT            NOT NULL,
  nombre_archivo         TEXT            NOT NULL,
  url                    TEXT            NOT NULL,
  tamano_archivo         TEXT,

  -- Auditoría
  fecha_subida           TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  eliminado_en           TEXT,           -- NULL = vigente

  CONSTRAINT fk_recursos_curso
    FOREIGN KEY (curso_id) REFERENCES cursos (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,

  CONSTRAINT fk_recursos_usuario
    FOREIGN KEY (subido_por) REFERENCES usuarios (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX idx_recursos_curso ON recursos (curso_id);
CREATE INDEX idx_recursos_usuario ON recursos (subido_por);
CREATE INDEX idx_recursos_tipo ON recursos (tipo);
CREATE INDEX idx_recursos_fecha_subida ON recursos (fecha_subida);

CREATE TRIGGER trg_recursos_fecha_actualizacion
AFTER UPDATE ON recursos
FOR EACH ROW
BEGIN
  UPDATE recursos
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
