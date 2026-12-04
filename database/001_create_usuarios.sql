-- ============================================================
-- Plataforma de Cursos · Tabla base: usuarios
-- Motor: SQLite 3
--
-- Aquí vive la identidad y el acceso de TODOS los usuarios.
-- Los datos propios de cada rol van en tablas de perfil.
--
-- NOTA: SQLite no aplica las claves foráneas por defecto.
-- Ejecuta PRAGMA foreign_keys = ON; en cada conexión.
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE usuarios (
  id                       INTEGER         NOT NULL PRIMARY KEY AUTOINCREMENT,

  -- Autenticación
  email                    TEXT            NOT NULL COLLATE NOCASE,
  password_hash            TEXT            NOT NULL, -- Hash bcrypt/argon2, nunca la contraseña en texto plano
  email_verificado         INTEGER         NOT NULL DEFAULT 0
                                           CHECK (email_verificado IN (0, 1)),

  -- Identidad
  nombres                  TEXT            NOT NULL,
  apellidos                TEXT            NOT NULL,
  telefono                 TEXT,
  avatar_url               TEXT,

  -- Rol y estado de la cuenta
  rol                      TEXT            NOT NULL
                                           CHECK (rol IN ('super_admin', 'instructor', 'student')),
  estado                   TEXT            NOT NULL DEFAULT 'activo'
                                           CHECK (estado IN ('activo', 'inactivo', 'suspendido')),
  terminos_aceptados_en    TEXT,
  ultimo_acceso            TEXT,

  -- Auditoría
  fecha_registro           TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion      TEXT            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  eliminado_en             TEXT            -- NULL = vigente (borrado lógico)
);

-- Un correo solo puede pertenecer a un usuario
CREATE UNIQUE INDEX uq_usuarios_email ON usuarios (email);

-- Índices para búsquedas y filtros frecuentes
CREATE INDEX idx_usuarios_rol ON usuarios (rol);
CREATE INDEX idx_usuarios_estado ON usuarios (estado);
CREATE INDEX idx_usuarios_nombre ON usuarios (apellidos, nombres);
CREATE INDEX idx_usuarios_fecha_registro ON usuarios (fecha_registro);

-- SQLite no soporta ON UPDATE CURRENT_TIMESTAMP: se actualiza con un trigger
CREATE TRIGGER trg_usuarios_fecha_actualizacion
AFTER UPDATE ON usuarios
FOR EACH ROW
BEGIN
  UPDATE usuarios
  SET fecha_actualizacion = CURRENT_TIMESTAMP
  WHERE id = OLD.id;
END;
