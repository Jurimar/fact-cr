const bcrypt = require('bcrypt');
const db = require('../config/database');

async function fixPassword() {
  console.log('\n🔧 REPARACIÓN DE CONTRASEÑA ADMIN\n');
  
  try {
    const password = 'admin123';
    console.log(`1️⃣ Generando hash para: "${password}"`);
    
    // Generar hash
    const hash = await bcrypt.hash(password, 10);
    console.log(`✅ Hash generado: ${hash}`);
    
    // Probar que el hash funciona ANTES de guardarlo
    console.log('\n2️⃣ Probando hash generado...');
    const testBeforeSave = await bcrypt.compare(password, hash);
    console.log(`   Resultado: ${testBeforeSave ? '✅ FUNCIONA' : '❌ NO FUNCIONA'}`);
    
    if (!testBeforeSave) {
      console.log('❌ El hash generado no funciona. Hay un problema con bcrypt.');
      process.exit(1);
    }
    
    // Actualizar en la base de datos
    console.log('\n3️⃣ Actualizando en la base de datos...');
    const updateResult = await db.query(
      `UPDATE usuarios 
       SET password_hash = $1,
           intentos_fallidos = 0,
           bloqueado_hasta = NULL
       WHERE username = 'admin'
       RETURNING id, username, email`,
      [hash]
    );
    
    if (updateResult.rows.length === 0) {
      console.log('❌ No se encontró el usuario admin');
      process.exit(1);
    }
    
    console.log('✅ Actualización exitosa');
    console.log(`   Usuario: ${updateResult.rows[0].username}`);
    console.log(`   Email: ${updateResult.rows[0].email}`);
    
    // Verificar que se guardó correctamente
    console.log('\n4️⃣ Verificando que se guardó correctamente...');
    const verifyResult = await db.query(
      'SELECT password_hash FROM usuarios WHERE username = $1',
      ['admin']
    );
    
    const savedHash = verifyResult.rows[0].password_hash;
    console.log(`   Hash guardado: ${savedHash}`);
    console.log(`   ¿Es igual al generado? ${savedHash === hash ? '✅ SÍ' : '❌ NO'}`);
    
    // Probar el hash guardado
    console.log('\n5️⃣ Probando el hash guardado...');
    const testAfterSave = await bcrypt.compare(password, savedHash);
    console.log(`   Resultado: ${testAfterSave ? '✅ FUNCIONA' : '❌ NO FUNCIONA'}`);
    
    if (testAfterSave) {
      console.log('\n✅✅✅ ¡ÉXITO! ✅✅✅');
      console.log('\n🎉 Ahora puedes iniciar sesión con:');
      console.log('   Usuario: admin');
      console.log('   Contraseña: admin123');
      console.log('');
    } else {
      console.log('\n❌ FALLO: El hash guardado no funciona');
      console.log('Puede haber un problema con la columna en PostgreSQL');
    }
    
  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error);
  } finally {
    process.exit(0);
  }
}

fixPassword();