const db = require('../config/database');

async function up() {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');

    // Tabla de exoneraciones
    await client.query(`
      CREATE TABLE IF NOT EXISTS exoneraciones (
        id SERIAL PRIMARY KEY,
        compania_id INTEGER REFERENCES companias(id) ON DELETE CASCADE,
        cliente_id INTEGER REFERENCES clientes(id) ON DELETE CASCADE,
        
        -- Datos del documento de exoneración
        tipo_documento VARCHAR(2) NOT NULL, -- 01=Exención, 02=Compras autorizadas, etc
        numero_documento VARCHAR(50) NOT NULL,
        nombre_institucion VARCHAR(200) NOT NULL,
        fecha_emision DATE NOT NULL,
        
        -- Porcentaje de exoneración
        porcentaje_exoneracion DECIMAL(5,2) NOT NULL DEFAULT 100.00,
        
        -- Vigencia
        fecha_inicio DATE NOT NULL,
        fecha_vencimiento DATE NOT NULL,
        
        -- Estado
        activo BOOLEAN DEFAULT true,
        
        -- Observaciones
        notas TEXT,
        
        -- Auditoría
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        
        CONSTRAINT chk_porcentaje CHECK (porcentaje_exoneracion >= 0 AND porcentaje_exoneracion <= 100)
      )
    `);

    // Tabla de artículos exonerados (relación muchos a muchos)
    await client.query(`
      CREATE TABLE IF NOT EXISTS exoneracion_articulos (
        id SERIAL PRIMARY KEY,
        exoneracion_id INTEGER REFERENCES exoneraciones(id) ON DELETE CASCADE,
        articulo_id INTEGER REFERENCES articulos(id) ON DELETE CASCADE,
        
        -- Puede tener un porcentaje específico diferente al general
        porcentaje_especifico DECIMAL(5,2),
        
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        
        CONSTRAINT uk_exoneracion_articulo UNIQUE(exoneracion_id, articulo_id)
      )
    `);

    // Índices
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_exoneraciones_cliente ON exoneraciones(cliente_id);
      CREATE INDEX IF NOT EXISTS idx_exoneraciones_compania ON exoneraciones(compania_id);
      CREATE INDEX IF NOT EXISTS idx_exoneraciones_activo ON exoneraciones(activo);
      CREATE INDEX IF NOT EXISTS idx_exoneraciones_vigencia ON exoneraciones(fecha_inicio, fecha_vencimiento);
      CREATE INDEX IF NOT EXISTS idx_exoneracion_articulos_exoneracion ON exoneracion_articulos(exoneracion_id);
      CREATE INDEX IF NOT EXISTS idx_exoneracion_articulos_articulo ON exoneracion_articulos(articulo_id);
    `);

    // Trigger para actualizar updated_at
    await client.query(`
      CREATE OR REPLACE FUNCTION update_exoneraciones_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trigger_update_exoneraciones ON exoneraciones;
      
      CREATE TRIGGER trigger_update_exoneraciones
        BEFORE UPDATE ON exoneraciones
        FOR EACH ROW
        EXECUTE FUNCTION update_exoneraciones_updated_at();
    `);

    await client.query('COMMIT');
    console.log('✅ Tablas de exoneraciones creadas exitosamente');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error en migración de exoneraciones:', error);
    throw error;
  } finally {
    client.release();
  }
}

async function down() {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');
    
    await client.query('DROP TRIGGER IF EXISTS trigger_update_exoneraciones ON exoneraciones');
    await client.query('DROP FUNCTION IF EXISTS update_exoneraciones_updated_at()');
    await client.query('DROP TABLE IF EXISTS exoneracion_articulos CASCADE');
    await client.query('DROP TABLE IF EXISTS exoneraciones CASCADE');
    
    await client.query('COMMIT');
    console.log('✅ Tablas de exoneraciones eliminadas');
    
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { up, down };