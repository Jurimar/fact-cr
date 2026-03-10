const db = require('../config/database');

async function up() {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');

    // Tabla de roles
    await client.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(50) UNIQUE NOT NULL,
        descripcion TEXT,
        permisos JSONB DEFAULT '{}',
        activo BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Insertar roles por defecto
    await client.query(`
      INSERT INTO roles (nombre, descripcion, permisos) VALUES
      ('administrador', 'Acceso total al sistema', '{
        "config": true,
        "usuarios": true,
        "pos": true,
        "clientes": true,
        "articulos": true,
        "facturas": true,
        "cuentas_cobrar": true,
        "reportes": true,
        "monitor": true
      }'),
      ('vendedor', 'Acceso a ventas y clientes', '{
        "pos": true,
        "clientes": true,
        "articulos": false,
        "facturas": true,
        "cuentas_cobrar": false,
        "reportes": false,
        "monitor": false
      }'),
      ('contador', 'Acceso a reportes y finanzas', '{
        "pos": false,
        "clientes": true,
        "articulos": false,
        "facturas": true,
        "cuentas_cobrar": true,
        "reportes": true,
        "monitor": true
      }')
      ON CONFLICT (nombre) DO NOTHING
    `);

    // Tabla de usuarios
    await client.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id SERIAL PRIMARY KEY,
        compania_id INTEGER REFERENCES companias(id) ON DELETE CASCADE,
        rol_id INTEGER REFERENCES roles(id),
        nombre_completo VARCHAR(200) NOT NULL,
        email VARCHAR(200) UNIQUE NOT NULL,
        username VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        cedula VARCHAR(50),
        telefono VARCHAR(50),
        activo BOOLEAN DEFAULT true,
        ultimo_acceso TIMESTAMP,
        intentos_fallidos INTEGER DEFAULT 0,
        bloqueado_hasta TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Índices
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_usuarios_compania ON usuarios(compania_id);
      CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
      CREATE INDEX IF NOT EXISTS idx_usuarios_username ON usuarios(username);
      CREATE INDEX IF NOT EXISTS idx_usuarios_rol ON usuarios(rol_id);
    `);

    // Tabla de sesiones (opcional, para tracking)
    await client.query(`
      CREATE TABLE IF NOT EXISTS sesiones (
        id SERIAL PRIMARY KEY,
        usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
        token_hash VARCHAR(255) NOT NULL,
        ip_address VARCHAR(50),
        user_agent TEXT,
        expira_en TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Crear usuario admin por defecto (password: admin123)
    // Hash de 'admin123' con bcrypt
    await client.query(`
      INSERT INTO usuarios (
        compania_id, rol_id, nombre_completo, email, username, password_hash
      )
      SELECT 
        1, 
        (SELECT id FROM roles WHERE nombre = 'administrador'), 
        'Administrador del Sistema',
        'admin@sistema.com',
        'admin',
        '$2b$10$rZY7fVQKZqxK5YhQ3wKHLOX5gEqQ8pHYxmZ0bR1xY4xZ6gQ8pHYxm'
      WHERE NOT EXISTS (SELECT 1 FROM usuarios WHERE username = 'admin')
    `);

    await client.query('COMMIT');
    console.log('✅ Tablas de usuarios y roles creadas exitosamente');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error en migración de usuarios:', error);
    throw error;
  } finally {
    client.release();
  }
}

async function down() {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');
    
    await client.query('DROP TABLE IF EXISTS sesiones CASCADE');
    await client.query('DROP TABLE IF EXISTS usuarios CASCADE');
    await client.query('DROP TABLE IF EXISTS roles CASCADE');
    
    await client.query('COMMIT');
    console.log('✅ Tablas de usuarios eliminadas');
    
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { up, down };