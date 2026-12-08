-- ============================================================
-- Plataforma de Cursos · Migración: campos de Payment Brick
-- Motor: SQLite 3 (Cloudflare D1)
--
-- Guarda el detalle del intento de pago que devuelve Mercado Pago:
-- método (visa, oxxo, banamex...), tipo (credit_card, ticket, atm...)
-- y la URL del comprobante para efectivo/ATM.
-- ============================================================

PRAGMA foreign_keys = ON;

ALTER TABLE payment_orders ADD COLUMN payment_method_id TEXT;
ALTER TABLE payment_orders ADD COLUMN payment_type_id TEXT;
ALTER TABLE payment_orders ADD COLUMN external_resource_url TEXT;
