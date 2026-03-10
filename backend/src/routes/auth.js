const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../config/database');
const { generarToken, verificarToken } = require('../middleware/auth');

// POST /api/auth/login - Iniciar sesión
router.post('/login', async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        mensaje: 'Usuario y contraseña son requeridos'
      });
    }

    // Buscar usuario
    const result = await client.query(
      `SELECT u.*, r.nombre as rol_nombre, r.permisos as rol_permisos,
              c.nombre_comercial as compania_nombre
       FROM usuarios u
       INNER JOIN roles r ON u.rol_id = r.id
       LEFT JOIN companias c ON u.compania_id = c.id
       WHERE (u.username = $1 OR u.email = $1) AND u.activo = true`,
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        mensaje: 'Usuario o contraseña incorrectos'
      });
    }

    const usuario = result.rows[0];

    // Verificar si está bloqueado
    if (usuario.bloqueado_hasta && new Date(usuario.bloqueado_hasta) > new Date()) {
      return res.status(403).json({
        success: false,
        mensaje: 'Usuario bloqueado temporalmente. Intente más tarde.'
      });
    }

    // Verificar contraseña
    const passwordValido = await bcrypt.compare(password, usuario.password_hash);

    if (!passwordValido) {
      // Incrementar intentos fallidos
      const intentos = usuario.intentos_fallidos + 1;
      let bloqueadoHasta = null;

      // Bloquear después de 5 intentos fallidos por 15 minutos
      if (intentos >= 5) {
        bloqueadoHasta = new Date(Date.now() + 15 * 60 * 1000);
      }

      await client.query(
        `UPDATE usuarios 
         SET intentos_fallidos = $1, bloqueado_hasta = $2 
         WHERE id = $3`,
        [intentos, bloqueadoHasta, usuario.id]
      );

      return res.status(401).json({
        success: false,
        mensaje: 'Usuario o contraseña incorrectos',
        intentosRestantes: Math.max(0, 5 - intentos)
      });
    }

    // Login exitoso - resetear intentos y actualizar último acceso
    await client.query(
      `UPDATE usuarios 
       SET intentos_fallidos = 0, 
           bloqueado_hasta = NULL, 
           ultimo_acceso = CURRENT_TIMESTAMP 
       WHERE id = $1`,
      [usuario.id]
    );

    // Generar token
    const token = generarToken(usuario);

    // Remover datos sensibles
    delete usuario.password_hash;

    res.json({
      success: true,
      mensaje: 'Inicio de sesión exitoso',
      data: {
        token,
        usuario: {
          id: usuario.id,
          nombre_completo: usuario.nombre_completo,
          email: usuario.email,
          username: usuario.username,
          rol: usuario.rol_nombre,
          permisos: usuario.rol_permisos,
          compania_id: usuario.compania_id,
          compania_nombre: usuario.compania_nombre
        }
      }
    });

  } catch (error) {
    console.error('❌ Error en login:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al iniciar sesión'
    });
  } finally {
    client.release();
  }
});

// GET /api/auth/me - Obtener usuario actual
router.get('/me', verificarToken, async (req, res) => {
  try {
    const usuario = { ...req.usuario };
    delete usuario.password_hash;

    res.json({
      success: true,
      data: {
        id: usuario.id,
        nombre_completo: usuario.nombre_completo,
        email: usuario.email,
        username: usuario.username,
        rol: usuario.rol_nombre,
        permisos: usuario.rol_permisos,
        compania_id: usuario.compania_id,
        compania_nombre: usuario.compania_nombre
      }
    });
  } catch (error) {
    console.error('Error al obtener usuario:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al obtener información del usuario'
    });
  }
});

// POST /api/auth/logout - Cerrar sesión
router.post('/logout', verificarToken, async (req, res) => {
  try {
    // Aquí podrías invalidar el token en una tabla de tokens revocados
    // Por ahora solo enviamos respuesta exitosa
    res.json({
      success: true,
      mensaje: 'Sesión cerrada exitosamente'
    });
  } catch (error) {
    console.error('Error en logout:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al cerrar sesión'
    });
  }
});

// POST /api/auth/cambiar-password - Cambiar contraseña
router.post('/cambiar-password', verificarToken, async (req, res) => {
  try {
    const { passwordActual, passwordNuevo } = req.body;

    if (!passwordActual || !passwordNuevo) {
      return res.status(400).json({
        success: false,
        mensaje: 'Contraseña actual y nueva son requeridas'
      });
    }

    if (passwordNuevo.length < 6) {
      return res.status(400).json({
        success: false,
        mensaje: 'La contraseña debe tener al menos 6 caracteres'
      });
    }

    // Obtener usuario con password
    const result = await db.query(
      'SELECT password_hash FROM usuarios WHERE id = $1',
      [req.usuario.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        mensaje: 'Usuario no encontrado'
      });
    }

    // Verificar contraseña actual
    const passwordValido = await bcrypt.compare(
      passwordActual,
      result.rows[0].password_hash
    );

    if (!passwordValido) {
      return res.status(401).json({
        success: false,
        mensaje: 'Contraseña actual incorrecta'
      });
    }

    // Hash de nueva contraseña
    const nuevoHash = await bcrypt.hash(passwordNuevo, 10);

    // Actualizar contraseña
    await db.query(
      'UPDATE usuarios SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [nuevoHash, req.usuario.id]
    );

    res.json({
      success: true,
      mensaje: 'Contraseña actualizada exitosamente'
    });

  } catch (error) {
    console.error('Error al cambiar contraseña:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al cambiar contraseña'
    });
  }
});

module.exports = router;