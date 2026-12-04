-- ============================================================
-- Plataforma de Cursos · Tabla: lecciones
-- Motor: SQLite 3
--
-- Reemplaza el arreglo `content` de cada sección en el frontend.
-- El contenido multimedia de cada lección vive en
-- `contenido_lecciones`.
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE lecciones (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  seccion_id             INTEGER         NOT NULL,
  titulo                 TEXT            NOT NULL,
  descripcion            TEXT,
  orden                  INTEGER         NOT NULL DEFAULT 0,
  es_preview             INTEGER         NOT NULL DEFAULT 0
                                         CHECK (es_preview IN (0, 1)),

  -- Auditoría y borrado lógico
  fecha_creacion         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  eliminado_en           TEXT,           -- NULL = vigente

  CONSTRAINT fk_lecciones_seccion
    FOREIGN KEY (seccion_id) REFERENCES secciones (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX idx_lecciones_seccion ON lecciones (seccion_id, orden);

CREATE TRIGGER trg_lecciones_fecha_actualizacion
AFTER UPDATE ON lecciones
FOR EACH ROW
BEGIN
  UPDATE lecciones
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
