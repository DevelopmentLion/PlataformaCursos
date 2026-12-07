-- ============================================================
-- Plataforma de Cursos · Migración: método de pago 'mercadopago'
-- Motor: SQLite 3 (Cloudflare D1)
--
-- SQLite no permite modificar un CHECK existente, así que se
-- reconstruye la tabla `pagos` conservando todos los datos.
-- Ninguna otra tabla referencia a `pagos`, por lo que el reemplazo
-- es seguro con las claves foráneas activas.
-- ============================================================

PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS pagos_new;

CREATE TABLE pagos_new (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  inscripcion_id         INTEGER,
  usuario_id             INTEGER         NOT NULL,
  curso_id               INTEGER         NOT NULL,

  monto                  REAL            NOT NULL CHECK (monto >= 0),
  moneda                 TEXT            NOT NULL DEFAULT 'USD',
  metodo                 TEXT            NOT NULL DEFAULT 'tarjeta'
                                         CHECK (metodo IN ('tarjeta', 'paypal', 'transferencia', 'gratis', 'mercadopago')),
  estado                 TEXT            NOT NULL DEFAULT 'pendiente'
                                         CHECK (estado IN ('pendiente', 'completado', 'fallido', 'reembolsado', 'cancelado')),

  referencia             TEXT,
  fecha_pago             TEXT,

  -- Auditoría
  fecha_creacion         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion    TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_pagos_inscripcion
    FOREIGN KEY (inscripcion_id) REFERENCES inscripciones (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,

  CONSTRAINT fk_pagos_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT fk_pagos_curso
    FOREIGN KEY (curso_id) REFERENCES cursos (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

INSERT INTO pagos_new
  (id, inscripcion_id, usuario_id, curso_id, monto, moneda, metodo, estado,
   referencia, fecha_pago, fecha_creacion, fecha_actualizacion)
SELECT
  id, inscripcion_id, usuario_id, curso_id, monto, moneda, metodo, estado,
  referencia, fecha_pago, fecha_creacion, fecha_actualizacion
FROM pagos;

DROP TABLE pagos;

ALTER TABLE pagos_new RENAME TO pagos;

CREATE INDEX IF NOT EXISTS idx_pagos_usuario
  ON pagos (usuario_id, fecha_creacion);
CREATE INDEX IF NOT EXISTS idx_pagos_curso ON pagos (curso_id);
CREATE INDEX IF NOT EXISTS idx_pagos_estado ON pagos (estado);
CREATE INDEX IF NOT EXISTS idx_pagos_fecha_pago ON pagos (fecha_pago);

CREATE UNIQUE INDEX IF NOT EXISTS uq_pagos_referencia
  ON pagos (referencia)
  WHERE referencia IS NOT NULL;

CREATE TRIGGER IF NOT EXISTS trg_pagos_fecha_actualizacion
AFTER UPDATE ON pagos
FOR EACH ROW
BEGIN
  UPDATE pagos
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
