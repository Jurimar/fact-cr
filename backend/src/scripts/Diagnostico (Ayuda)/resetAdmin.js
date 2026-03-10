const bcrypt = require('bcrypt');
const db = require('../config/database');

async function resetAdmin() {
  try {
    console.log('🔧 Reseteando usuario admin...\n');
    
    // Eliminar usuario existente
    await db.query("DELETE FROM usuarios WHERE username = 'admin'");
    console.log('✅ Usuario admin eliminado');
    
    // Generar hash nuevo
    const password = 'admin123';
    const hash = await bcrypt.hash(password, 10);
    console.log('✅ Hash generado:', hash);
    console.log('   Longitud:', hash.length);
    
    // Probar que funciona
    const test = await bcrypt.compare(password, hash);
    console.log('✅ Prueba de hash:', test ? 'VÁLIDO' : 'INVÁLIDO');
    
    if (!test) {
      console.log('❌ El hash generado no es válido');
      process.exit(1);
    }
    
    // Insertar usuario nuevo
    const result = await db.query(
      `INSERT INTO usuarios (
        compania_id, rol_id, nombre_completo, email, username, password_hash, activo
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
    
    console.log('\n✅ Usuario admin creado:');
    console.log('   ID:', result.rows[0].id);
    console.log('   Username:', result.rows[0].username);
    console.log('   Email:', result.rows[0].email);
    
    // Verificar que se guardó correctamente
    const verify = await db.query(
      'SELECT password_hash FROM usuarios WHERE username = $1',
      ['admin']
    );
    
    const savedHash = verify.rows[0].password_hash;
    console.log('\n✅ Verificando hash guardado:');
    console.log('   Longitud:', savedHash.length);
    console.log('   ¿Coincide?', savedHash === hash ? 'SÍ' : 'NO');
    
    const testSaved = await bcrypt.compare(password, savedHash);
    console.log('   ¿Funciona?', testSaved ? 'SÍ' : 'NO');
    
    if (testSaved) {
      console.log('\n🎉 ¡ÉXITO! Ahora puedes iniciar sesión con:');
      console.log('   Usuario: admin');
      console.log('   Contraseña: admin123\n');
    } else {
      console.log('\n❌ ERROR: El hash guardado no funciona\n');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    process.exit(0);
  }
}

resetAdmin();