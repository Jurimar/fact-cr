-- Base de datos multi-compañía para facturación electrónica Costa Rica

-- Tabla de compañías (multi-tenant)
CREATE TABLE IF NOT EXISTS companias (
    id SERIAL PRIMARY KEY,
    nombre_comercial VARCHAR(200) NOT NULL,
    razon_social VARCHAR(200) NOT NULL,
    cedula_juridica VARCHAR(20) UNIQUE NOT NULL,
    tipo_identificacion VARCHAR(2) DEFAULT '02',
    
    -- Dirección
    provincia VARCHAR(100),
    canton VARCHAR(100),
    distrito VARCHAR(100),
    barrio VARCHAR(100),
    otras_senas TEXT,
    
    -- Contacto
    telefono VARCHAR(20),
    codigo_pais_tel VARCHAR(3) DEFAULT '506',
    correo_electronico VARCHAR(150),
    sitio_web VARCHAR(200),
    
    -- Actividad económica
    actividad_economica VARCHAR(10) NOT NULL,
    
    -- Configuración Hacienda
    usuario_hacienda VARCHAR(100),
    password_hacienda VARCHAR(200), -- Encriptado
    ambiente_hacienda VARCHAR(20) DEFAULT 'stag', -- stag o produccion
    
    -- Consecutivos
    consecutivo_fe VARCHAR(20) DEFAULT '00100001010000000001',
    consecutivo_te VARCHAR(20) DEFAULT '00100001040000000001',
    consecutivo_nc VARCHAR(20) DEFAULT '00100001020000000001',
    consecutivo_nd VARCHAR(20) DEFAULT '00100001030000000001',
    
    -- Logo y branding
    logo_url TEXT,
    color_primario VARCHAR(7) DEFAULT '#1e40af',
    color_secundario VARCHAR(7) DEFAULT '#3b82f6',
    
    -- Estado
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de usuarios del sistema
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    compania_id INTEGER REFERENCES companias(id),
    nombre VARCHAR(200) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(200) NOT NULL, -- Hash bcrypt
    rol VARCHAR(20) DEFAULT 'usuario', -- admin, usuario, contador
    activo BOOLEAN DEFAULT true,
    ultimo_acceso TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de clientes (por compañía)
CREATE TABLE IF NOT EXISTS clientes (
    id SERIAL PRIMARY KEY,
    compania_id INTEGER REFERENCES companias(id) NOT NULL,
    nombre VARCHAR(200) NOT NULL,
    cedula VARCHAR(20) NOT NULL,
    tipo_identificacion VARCHAR(2) NOT NULL,
    direccion TEXT,
    provincia VARCHAR(100),
    canton VARCHAR(100),
    distrito VARCHAR(100),
    barrio VARCHAR(100),
    otras_senas TEXT,
    correo VARCHAR(150),
    telefono VARCHAR(20),
    codigo_pais_tel VARCHAR(3) DEFAULT '506',
    actividad_economica VARCHAR(10),
    tipo_exoneracion VARCHAR(2),
    numero_documento_exoneracion VARCHAR(50),
    nombre_institucion_exoneracion VARCHAR(200),
    fecha_emision_exoneracion DATE,
    porcentaje_exoneracion DECIMAL(5,2),
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(compania_id, cedula)
);

-- Tabla de artículos (por compañía)
CREATE TABLE IF NOT EXISTS articulos (
    id SERIAL PRIMARY KEY,
    compania_id INTEGER REFERENCES companias(id) NOT NULL,
    codigo VARCHAR(50) NOT NULL,
    descripcion VARCHAR(500) NOT NULL,
    codigo_cabys VARCHAR(13) NOT NULL,
    unidad_medida VARCHAR(10) DEFAULT 'Unid',
    precio_unitario DECIMAL(18,5) NOT NULL,
    aplica_impuesto BOOLEAN DEFAULT true,
    tarifa_impuesto DECIMAL(5,2) DEFAULT 13.00,
    tipo_tarifa VARCHAR(2) DEFAULT '08',
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(compania_id, codigo)
);

-- Tabla de facturas (por compañía)
CREATE TABLE IF NOT EXISTS facturas (
    id SERIAL PRIMARY KEY,
    compania_id INTEGER REFERENCES companias(id) NOT NULL,
    numero_consecutivo VARCHAR(20) NOT NULL,
    clave VARCHAR(50) UNIQUE,
    tipo_documento VARCHAR(2) NOT NULL,
    cliente_id INTEGER REFERENCES clientes(id),
    fecha_emision TIMESTAMP NOT NULL,
    tipo_venta VARCHAR(2) NOT NULL,
    condicion_venta VARCHAR(2) NOT NULL,
    plazo_credito INTEGER,
    medio_pago VARCHAR(2),
    subtotal DECIMAL(18,5) NOT NULL,
    descuento DECIMAL(18,5) DEFAULT 0,
    impuesto DECIMAL(18,5) NOT NULL,
    exoneracion DECIMAL(18,5) DEFAULT 0,
    total DECIMAL(18,5) NOT NULL,
    estado_hacienda VARCHAR(20) DEFAULT 'pendiente',
    fecha_envio_hacienda TIMESTAMP,
    mensaje_hacienda TEXT,
    xml_enviado TEXT,
    xml_respuesta TEXT,
    activo BOOLEAN DEFAULT true,
    anulada BOOLEAN DEFAULT false,
    fecha_anulacion TIMESTAMP,
    motivo_anulacion TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(compania_id, numero_consecutivo)
);

-- Tabla de detalle de facturas
CREATE TABLE IF NOT EXISTS factura_detalle (
    id SERIAL PRIMARY KEY,
    factura_id INTEGER REFERENCES facturas(id) ON DELETE CASCADE,
    numero_linea INTEGER NOT NULL,
    articulo_id INTEGER REFERENCES articulos(id),
    codigo_articulo VARCHAR(50) NOT NULL,
    descripcion VARCHAR(500) NOT NULL,
    codigo_cabys VARCHAR(13) NOT NULL,
    cantidad DECIMAL(18,5) NOT NULL,
    unidad_medida VARCHAR(10) NOT NULL,
    precio_unitario DECIMAL(18,5) NOT NULL,
    monto_total DECIMAL(18,5) NOT NULL,
    subtotal DECIMAL(18,5) NOT NULL,
    descuento DECIMAL(18,5) DEFAULT 0,
    base_imponible DECIMAL(18,5) NOT NULL,
    tarifa_impuesto DECIMAL(5,2),
    monto_impuesto DECIMAL(18,5) DEFAULT 0,
    monto_total_linea DECIMAL(18,5) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de cuentas por cobrar
CREATE TABLE IF NOT EXISTS cuentas_por_cobrar (
    id SERIAL PRIMARY KEY,
    compania_id INTEGER REFERENCES companias(id) NOT NULL,
    factura_id INTEGER REFERENCES facturas(id),
    cliente_id INTEGER REFERENCES clientes(id),
    monto_original DECIMAL(18,5) NOT NULL,
    saldo_pendiente DECIMAL(18,5) NOT NULL,
    fecha_vencimiento DATE NOT NULL,
    estado VARCHAR(20) DEFAULT 'pendiente',
    dias_vencidos INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de abonos
CREATE TABLE IF NOT EXISTS abonos (
    id SERIAL PRIMARY KEY,
    cuenta_por_cobrar_id INTEGER REFERENCES cuentas_por_cobrar(id),
    factura_id INTEGER REFERENCES facturas(id),
    fecha_pago TIMESTAMP NOT NULL,
    monto DECIMAL(18,5) NOT NULL,
    medio_pago VARCHAR(2),
    referencia VARCHAR(100),
    notas TEXT,
    usuario_registro VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de logs del sistema
CREATE TABLE IF NOT EXISTS logs_sistema (
    id SERIAL PRIMARY KEY,
    compania_id INTEGER REFERENCES companias(id),
    tipo VARCHAR(50) NOT NULL,
    descripcion TEXT,
    datos JSONB,
    usuario_id INTEGER REFERENCES usuarios(id),
    ip_address VARCHAR(45),
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para mejorar performance
CREATE INDEX IF NOT EXISTS idx_clientes_compania ON clientes(compania_id);
CREATE INDEX IF NOT EXISTS idx_articulos_compania ON articulos(compania_id);
CREATE INDEX IF NOT EXISTS idx_facturas_compania ON facturas(compania_id);
CREATE INDEX IF NOT EXISTS idx_facturas_cliente ON facturas(cliente_id);
CREATE INDEX IF NOT EXISTS idx_facturas_fecha ON facturas(fecha_emision);
CREATE INDEX IF NOT EXISTS idx_facturas_estado ON facturas(estado_hacienda);
CREATE INDEX IF NOT EXISTS idx_cuentas_compania ON cuentas_por_cobrar(compania_id);
CREATE INDEX IF NOT EXISTS idx_cuentas_estado ON cuentas_por_cobrar(estado);
CREATE INDEX IF NOT EXISTS idx_cuentas_cliente ON cuentas_por_cobrar(cliente_id);
CREATE INDEX IF NOT EXISTS idx_abonos_factura ON abonos(factura_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_compania ON usuarios(compania_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);

-- Función para actualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para actualizar updated_at
DROP TRIGGER IF EXISTS update_companias_updated_at ON companias;
CREATE TRIGGER update_companias_updated_at BEFORE UPDATE ON companias
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_clientes_updated_at ON clientes;
CREATE TRIGGER update_clientes_updated_at BEFORE UPDATE ON clientes
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_articulos_updated_at ON articulos;
CREATE TRIGGER update_articulos_updated_at BEFORE UPDATE ON articulos
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_facturas_updated_at ON facturas;
CREATE TRIGGER update_facturas_updated_at BEFORE UPDATE ON facturas
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_usuarios_updated_at ON usuarios;
CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON usuarios
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insertar compañía demo (opcional)
INSERT INTO companias (
    nombre_comercial, razon_social, cedula_juridica,
    provincia, canton, distrito, barrio,
    otras_senas, telefono, correo_electronico,
    actividad_economica, ambiente_hacienda
) VALUES (
    'Demo Empresa S.A.',
    'Empresa Demostración Sociedad Anónima',
    '3101234567',
    '1', '1', '1', '01',
    'San José, Costa Rica',
    '22223333',
    'demo@empresa.com',
    '620100',
    'stag'
) ON CONFLICT (cedula_juridica) DO NOTHING;

-- Insertar usuario admin demo
INSERT INTO usuarios (
    compania_id,
    nombre,
    email,
    password,
    rol
) VALUES (
    1,
    'Administrador',
    'admin@demo.com',
    '$2a$10$XqKzWq7hJzC6Uh3z.Z8Lru5EGxKVqOqF7tXJ8GvYZqzUqYvNJZ8K2', -- password: admin123
    'admin'
) ON CONFLICT (email) DO NOTHING;