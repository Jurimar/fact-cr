const bcrypt = require('bcrypt');

async function generateHash() {
  const password = 'admin123';
  const hash = await bcrypt.hash(password, 10);
  
  console.log('\n=================================');
  console.log('📝 Hash generado para password: admin123');
  console.log('=================================');
  console.log(hash);
  console.log('=================================\n');
  
  // Verificar que el hash funciona
  const isValid = await bcrypt.compare('admin123', hash);
  console.log('✅ Verificación:', isValid ? 'CORRECTA' : 'INCORRECTA');
  
  console.log('\n💡 SQL para insertar usuario admin:');
  console.log(`
INSERT INTO usuarios (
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
  '${hash}',
  true
) ON CONFLICT (username) DO UPDATE 
SET password_hash = EXCLUDED.password_hash;
  `);
}

generateHash();