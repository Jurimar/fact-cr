const bcrypt = require('bcrypt');
const db = require('../config/database');

async function createAdmin() {
  try {
    console.log('Creating admin user...\n');
    
    // Password como string explícito
    const passwordString = String('admin123');
    console.log('Password:', passwordString);
    console.log('Password type:', typeof passwordString);
    console.log('Password length:', passwordString.length);
    
    // Generar hash
    console.log('\nGenerating hash...');
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(passwordString, salt);
    
    console.log('Hash generated:', hash);
    console.log('Hash length:', hash.length);
    
    // Verificar hash
    console.log('\nTesting hash...');
    const isValid = await bcrypt.compare(passwordString, hash);
    console.log('Hash is valid:', isValid);
    
    if (!isValid) {
      throw new Error('Generated hash is not valid!');
    }
    
    // Verificar que no existe el usuario
    const existing = await db.query(
      "SELECT id FROM usuarios WHERE username = 'admin'"
    );
    
    if (existing.rows.length > 0) {
      console.log('\nAdmin user already exists, deleting...');
      await db.query("DELETE FROM usuarios WHERE username = 'admin'");
    }
    
    // Insertar usuario
    console.log('\nInserting user...');
    const result = await db.query(
      `INSERT INTO usuarios (
        compania_id,
        rol_id,
        nombre_completo,
        email,
        username,
        password_hash,
        activo,
        intentos_fallidos,
        bloqueado_hasta
      ) VALUES (
        1,
        (SELECT id FROM roles WHERE nombre = 'administrador'),
        'Administrador del Sistema',
        'admin@sistema.com',
        'admin',
        $1,
        true,
        0,
        NULL
      ) RETURNING id, username, email`,
      [hash]
    );
    
    console.log('\nUser created successfully:');
    console.log('ID:', result.rows[0].id);
    console.log('Username:', result.rows[0].username);
    console.log('Email:', result.rows[0].email);
    
    // Verificar el hash guardado
    console.log('\nVerifying saved hash...');
    const verify = await db.query(
      `SELECT 
        password_hash,
        LENGTH(password_hash) as hash_length,
        SUBSTRING(password_hash, 1, 10) as hash_preview
      FROM usuarios 
      WHERE username = 'admin'`
    );
    
    const savedHash = verify.rows[0].password_hash;
    console.log('Saved hash length:', verify.rows[0].hash_length);
    console.log('Saved hash preview:', verify.rows[0].hash_preview);
    console.log('Hashes match:', savedHash === hash);
    
    // Probar el hash guardado
    const testSaved = await bcrypt.compare(passwordString, savedHash);
    console.log('Saved hash works:', testSaved);
    
    if (testSaved) {
      console.log('\n✅ SUCCESS! You can now login with:');
      console.log('   Username: admin');
      console.log('   Password: admin123\n');
    } else {
      console.log('\n❌ ERROR: Saved hash does not work!\n');
      throw new Error('Hash verification failed');
    }
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

createAdmin();