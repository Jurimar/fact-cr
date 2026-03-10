const bcrypt = require('bcrypt');
const db = require('../config/database');

async function initializeSystem() {
  try {
    console.log('\n🚀 Inicializando sistema...\n');
    
    // 1. Verificar si ya existe un admin
    const adminExists = await db.query(
      "SELECT id FROM usuarios WHERE rol_id = (SELECT id FROM roles WHERE nombre = 'administrador')"
    );
    
    if (adminExists.rows.length > 0) {
      console.log('✅ Ya existe un usuario administrador. No se requiere inicialización.');
      return;
    }
    
    console.log('📝 No se encontró usuario administrador. Creando...\n');
    
    // 2. Generar contraseña aleatoria o usar una por defecto
    const defaultPassword = process.env.ADMIN_DEFAULT_PASSWORD || 'admin123';
    const hash = await bcrypt.hash(defaultPassword, 10);
    
    // 3. Crear usuario admin
    const result = await db.query(
      `INSERT INTO usuarios (
        compania_id,
        rol_id,
        nombre_completo,
        email,
        username,
        password_hash,
        activo
      ) VALUES (
        1,
        (SELECT id FROM roles WHERE nombre = 'administrador'),
        'Administrador del Sistema',
        'admin@sistema.com',
        'admin',
        $1,
        true
      ) RETURNING id, username, email`,
      [hash]
    );
    
    console.log('✅ Usuario administrador creado:');
    console.log(`   Username: ${result.rows[0].username}`);
    console.log(`   Email: ${result.rows[0].email}`);
    console.log(`   Password: ${defaultPassword}`);
    console.log('\n⚠️  IMPORTANTE: Cambia esta contraseña después del primer login\n');
    
  } catch (error) {
    console.error('❌ Error al inicializar sistema:', error.message);
    throw error;
  }
}

// Exportar para usar en otras partes
module.exports = { initializeSystem };

// Si se ejecuta directamente
if (require.main === module) {
  initializeSystem()
    .then(() => {
      console.log('✅ Inicialización completada\n');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Error fatal:', error);
      process.exit(1);
    });
}