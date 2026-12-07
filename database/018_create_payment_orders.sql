-- ============================================================
-- Plataforma de Cursos · Tablas: payment_orders y payment_order_items
-- Motor: SQLite 3 (Cloudflare D1)
--
-- Capa de órdenes de pago para Mercado Pago (moneda MXN).
--
-- Una orden puede incluir varios cursos. El detalle se guarda en
-- `payment_order_items`; la tabla `pagos` se mantiene como registro
-- financiero por curso y se llena cuando Mercado Pago confirma el pago.
--
-- Los montos se guardan en centavos para evitar errores de punto
-- flotante (ej. $499.00 MXN => 49900).
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS payment_orders (
  id                  TEXT            NOT NULL PRIMARY KEY, -- UUID generado por el backend
  usuario_id          INTEGER         NOT NULL,
  description         TEXT            NOT NULL,
  amount_cents        INTEGER         NOT NULL CHECK (amount_cents >= 0),
  currency            TEXT            NOT NULL DEFAULT 'MXN'
                                      CHECK (currency IN ('MXN')),
  payer_email         TEXT            NOT NULL,
  status              TEXT            NOT NULL DEFAULT 'pending'
                                      CHECK (status IN (
                                        'pending', 'in_process', 'approved',
                                        'rejected', 'cancelled', 'refunded',
                                        'charged_back'
                                      )),
  status_detail       TEXT,                                -- detalle que devuelve Mercado Pago
  mp_preference_id    TEXT,                                -- ID de la preferencia de Checkout Pro
  mp_payment_id       TEXT,                                -- ID del pago aprobado en Mercado Pago
  external_reference  TEXT            NOT NULL,            -- referencia enviada a Mercado Pago

  -- Auditoría
  created_at          TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_payment_orders_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS payment_order_items (
  id                 INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,
  order_id           TEXT            NOT NULL,
  curso_id           INTEGER         NOT NULL,
  titulo             TEXT            NOT NULL,            -- nombre del curso al momento de comprar
  unit_amount_cents  INTEGER         NOT NULL CHECK (unit_amount_cents >= 0),
  quantity           INTEGER         NOT NULL DEFAULT 1 CHECK (quantity > 0),

  created_at         TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_payment_order_items_order
    FOREIGN KEY (order_id) REFERENCES payment_orders (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT fk_payment_order_items_curso
    FOREIGN KEY (curso_id) REFERENCES cursos (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT uq_payment_order_items_curso UNIQUE (order_id, curso_id)
);

CREATE INDEX IF NOT EXISTS idx_payment_orders_usuario
  ON payment_orders (usuario_id, created_at);
CREATE INDEX IF NOT EXISTS idx_payment_orders_status
  ON payment_orders (status);

CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_orders_preference
  ON payment_orders (mp_preference_id)
  WHERE mp_preference_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_orders_payment
  ON payment_orders (mp_payment_id)
  WHERE mp_payment_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_orders_external_ref
  ON payment_orders (external_reference);

CREATE INDEX IF NOT EXISTS idx_payment_order_items_order
  ON payment_order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_payment_order_items_curso
  ON payment_order_items (curso_id);

CREATE TRIGGER IF NOT EXISTS trg_payment_orders_fecha_actualizacion
AFTER UPDATE ON payment_orders
FOR EACH ROW
BEGIN
  UPDATE payment_orders
  SET updated_at = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
