const { pool } = require('./database');
const fs = require('fs');
const path = require('path');

async function runMigrations() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Iniciando migraciones de base de datos...');
    
    // Crear tabla de control de migraciones si no existe
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Verificar si ya se ejecutó la migración inicial
    const checkResult = await client.query(
      "SELECT * FROM migrations WHERE name = 'initial_schema'"
    );
    
    if (checkResult.rows.length > 0) {
      console.log('✅ La base de datos ya está inicializada');
      return;
    }
    
    console.log('📝 Ejecutando migración inicial...');
    
    // Leer y ejecutar el schema SQL
    const schemaPath = path.join(__dirname, '..', '..', 'schema.sql');
    
    if (!fs.existsSync(schemaPath)) {
      console.log('⚠️  Archivo schema.sql no encontrado, creando tablas manualmente...');
      await createTablesManually(client);
    } else {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      await client.query(schemaSql);
    }
    
    // Registrar migración ejecutada
    await client.query(
      "INSERT INTO migrations (name) VALUES ('initial_schema')"
    );
    
    console.log('✅ Migración completada exitosamente');
    
  } catch (error) {
    console.error('❌ Error al ejecutar migraciones:', error);
    throw error;
  } finally {
    client.release();
  }
}

async function createTablesManually(client) {
  console.log('🔨 Creando tablas manualmente...');
  
  // Tabla de clientes
  await client.query(`
    CREATE TABLE IF NOT EXISTS clientes (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(200) NOT NULL,
      cedula VARCHAR(20) UNIQUE NOT NULL,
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
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('  ✓ Tabla clientes creada');
  
  // Tabla de artículos
  await client.query(`
    CREATE TABLE IF NOT EXISTS articulos (
      id SERIAL PRIMARY KEY,
      codigo VARCHAR(50) UNIQUE NOT NULL,
      descripcion VARCHAR(500) NOT NULL,
      codigo_cabys VARCHAR(13) NOT NULL,
      unidad_medida VARCHAR(10) DEFAULT 'Unid',
      precio_unitario DECIMAL(18,5) NOT NULL,
      aplica_impuesto BOOLEAN DEFAULT true,
      tarifa_impuesto DECIMAL(5,2) DEFAULT 13.00,
      tipo_tarifa VARCHAR(2) DEFAULT '08',
      activo BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('  ✓ Tabla articulos creada');
  
  // Tabla de facturas
  await client.query(`
    CREATE TABLE IF NOT EXISTS facturas (
      id SERIAL PRIMARY KEY,
      numero_consecutivo VARCHAR(20) UNIQUE NOT NULL,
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
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('  ✓ Tabla facturas creada');
  
  // Tabla de detalle de facturas
  await client.query(`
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
    )
  `);
  console.log('  ✓ Tabla factura_detalle creada');
  
  // Tabla de cuentas por cobrar
  await client.query(`
    CREATE TABLE IF NOT EXISTS cuentas_por_cobrar (
      id SERIAL PRIMARY KEY,
      factura_id INTEGER REFERENCES facturas(id),
      cliente_id INTEGER REFERENCES clientes(id),
      monto_original DECIMAL(18,5) NOT NULL,
      saldo_pendiente DECIMAL(18,5) NOT NULL,
      fecha_vencimiento DATE NOT NULL,
      estado VARCHAR(20) DEFAULT 'pendiente',
      dias_vencidos INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('  ✓ Tabla cuentas_por_cobrar creada');
  
  // Tabla de abonos
  await client.query(`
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
    )
  `);
  console.log('  ✓ Tabla abonos creada');
  
  // Tabla de configuración
  await client.query(`
    CREATE TABLE IF NOT EXISTS configuracion (
      id SERIAL PRIMARY KEY,
      clave VARCHAR(100) UNIQUE NOT NULL,
      valor TEXT,
      descripcion TEXT,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('  ✓ Tabla configuracion creada');
  
  // Tabla de logs del sistema
  await client.query(`
    CREATE TABLE IF NOT EXISTS logs_sistema (
      id SERIAL PRIMARY KEY,
      tipo VARCHAR(50) NOT NULL,
      datos JSONB,
      fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('  ✓ Tabla logs_sistema creada');
  
  // Insertar configuración inicial
  await client.query(`
    INSERT INTO configuracion (clave, valor, descripcion) VALUES
    ('cedula_emisor', '', 'Cédula jurídica del emisor'),
    ('nombre_comercial', '', 'Nombre comercial'),
    ('actividad_economica', '', 'Código de actividad económica'),
    ('url_hacienda_prod', 'https://api.comprobanteselectronicos.go.cr/recepcion/v1/recepcion', 'URL producción Hacienda'),
    ('url_hacienda_test', 'https://api-sandbox.comprobanteselectronicos.go.cr/recepcion/v1/recepcion', 'URL sandbox Hacienda'),
    ('usuario_hacienda', '', 'Usuario ATV Hacienda'),
    ('password_hacienda', '', 'Password ATV Hacienda'),
    ('consecutivo_fe', '00100001010000000001', 'Consecutivo factura electrónica'),
    ('consecutivo_te', '00100001040000000001', 'Consecutivo tiquete electrónico'),
    ('ambiente', 'test', 'Ambiente: test o produccion')
    ON CONFLICT (clave) DO NOTHING
  `);
  console.log('  ✓ Configuración inicial insertada');
  
  // Crear índices
  await client.query('CREATE INDEX IF NOT EXISTS idx_facturas_cliente ON facturas(cliente_id)');
  await client.query('CREATE INDEX IF NOT EXISTS idx_facturas_fecha ON facturas(fecha_emision)');
  await client.query('CREATE INDEX IF NOT EXISTS idx_facturas_estado ON facturas(estado_hacienda)');
  await client.query('CREATE INDEX IF NOT EXISTS idx_cuentas_estado ON cuentas_por_cobrar(estado)');
  await client.query('CREATE INDEX IF NOT EXISTS idx_cuentas_cliente ON cuentas_por_cobrar(cliente_id)');
  await client.query('CREATE INDEX IF NOT EXISTS idx_abonos_factura ON abonos(factura_id)');
  console.log('  ✓ Índices creados');
  
  // Crear función para actualizar updated_at
  await client.query(`
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
    END;
    $$ language 'plpgsql'
  `);
  
  // Crear triggers
  await client.query(`
    DROP TRIGGER IF EXISTS update_clientes_updated_at ON clientes;
    CREATE TRIGGER update_clientes_updated_at BEFORE UPDATE ON clientes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()
  `);
  
  await client.query(`
    DROP TRIGGER IF EXISTS update_articulos_updated_at ON articulos;
    CREATE TRIGGER update_articulos_updated_at BEFORE UPDATE ON articulos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()
  `);
  
  await client.query(`
    DROP TRIGGER IF EXISTS update_facturas_updated_at ON facturas;
    CREATE TRIGGER update_facturas_updated_at BEFORE UPDATE ON facturas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()
  `);
  
  console.log('  ✓ Triggers creados');
}

// Ejecutar si se llama directamente
if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('✅ Proceso de migración completado');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Error en proceso de migración:', error);
      process.exit(1);
    });
}

module.exports = { runMigrations };