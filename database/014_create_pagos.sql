-- ============================================================
-- Plataforma de Cursos · Tabla: pagos
-- Motor: SQLite 3
--
-- Registro de compras/inscripciones pagadas. El carrito del
-- frontend es local; al confirmar una compra se crea un pago
-- y, cuando corresponda, una inscripción.
--
-- `inscripcion_id` es opcional porque el pago puede registrarse
-- antes de crear la inscripción.
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE pagos (
  id                     INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  inscripcion_id         INTEGER,        -- NULL = pago sin inscripción asociada
  usuario_id             INTEGER         NOT NULL,
  curso_id               INTEGER         NOT NULL,

  monto                  REAL            NOT NULL CHECK (monto >= 0),
  moneda                 TEXT            NOT NULL DEFAULT 'USD',
  metodo                 TEXT            NOT NULL DEFAULT 'tarjeta'
                                         CHECK (metodo IN ('tarjeta', 'paypal', 'transferencia', 'gratis')),
  estado                 TEXT            NOT NULL DEFAULT 'pendiente'
                                         CHECK (estado IN ('pendiente', 'completado', 'fallido', 'reembolsado', 'cancelado')),

  referencia             TEXT,           -- ID de la pasarela de pago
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

CREATE INDEX idx_pagos_usuario ON pagos (usuario_id, fecha_creacion);
CREATE INDEX idx_pagos_curso ON pagos (curso_id);
CREATE INDEX idx_pagos_estado ON pagos (estado);
CREATE INDEX idx_pagos_fecha_pago ON pagos (fecha_pago);

-- La referencia de pasarela no puede repetirse; NULL está permitido
CREATE UNIQUE INDEX uq_pagos_referencia
  ON pagos (referencia)
  WHERE referencia IS NOT NULL;

CREATE TRIGGER trg_pagos_fecha_actualizacion
AFTER UPDATE ON pagos
FOR EACH ROW
BEGIN
  UPDATE pagos
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
