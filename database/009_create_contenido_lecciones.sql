-- ============================================================
-- Plataforma de Cursos · Tabla: contenido_lecciones
-- Motor: SQLite 3
--
-- Reemplaza el arreglo `content` de cada lección.
-- Tipos soportados por el frontend: video, pdf, text, image, file.
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE contenido_lecciones (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  leccion_id             INTEGER         NOT NULL,

  tipo                   TEXT            NOT NULL
                                         CHECK (tipo IN ('video', 'pdf', 'text', 'image', 'file')),
  titulo                 TEXT            NOT NULL,

  -- Un contenido puede ser un enlace/archivo o texto plano
  url                    TEXT,
  contenido              TEXT,

  duracion               TEXT,
  tamano_archivo         TEXT,
  orden                  INTEGER         NOT NULL DEFAULT 0,

  -- Auditoría y borrado lógico
  fecha_creacion         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  eliminado_en           TEXT,           -- NULL = vigente

  -- Un contenido de texto debe tener `contenido`; los demás, `url`
  CONSTRAINT ck_contenido_lecciones_fuente
    CHECK (
      (tipo = 'text' AND contenido IS NOT NULL) OR
      (tipo <> 'text' AND url IS NOT NULL)
    ),

  CONSTRAINT fk_contenido_lecciones_leccion
    FOREIGN KEY (leccion_id) REFERENCES lecciones (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX idx_contenido_lecciones_leccion
  ON contenido_lecciones (leccion_id, orden);

CREATE TRIGGER trg_contenido_lecciones_fecha_actualizacion
AFTER UPDATE ON contenido_lecciones
FOR EACH ROW
BEGIN
  UPDATE contenido_lecciones
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
