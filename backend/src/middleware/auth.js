const jwt = require('jsonwebtoken');
const db = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'tu_clave_secreta_super_segura_cambiala_en_produccion';
const JWT_EXPIRES_IN = '24h';

// Middleware para verificar token JWT
async function verificarToken(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({
        success: false,
        mensaje: 'Token no proporcionado'
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    // Verificar que el usuario aún existe y está activo
    const result = await db.query(
      `SELECT u.*, r.nombre as rol_nombre, r.permisos as rol_permisos,
              c.nombre_comercial as compania_nombre
       FROM usuarios u
       INNER JOIN roles r ON u.rol_id = r.id
       LEFT JOIN companias c ON u.compania_id = c.id
       WHERE u.id = $1 AND u.activo = true`,
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        mensaje: 'Usuario no encontrado o inactivo'
      });
    }

    // Agregar información del usuario al request
    req.usuario = result.rows[0];
    next();

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        mensaje: 'Token inválido'
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        mensaje: 'Token expirado'
      });
    }
    return res.status(500).json({
      success: false,
      mensaje: 'Error al verificar token'
    });
  }
}

// Middleware para verificar permisos específicos
function verificarPermiso(permiso) {
  return (req, res, next) => {
    try {
      const permisos = req.usuario.rol_permisos;

      // Admin tiene todos los permisos
      if (req.usuario.rol_nombre === 'administrador') {
        return next();
      }

      if (!permisos || !permisos[permiso]) {
        return res.status(403).json({
          success: false,
          mensaje: 'No tienes permisos para realizar esta acción'
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        mensaje: 'Error al verificar permisos'
      });
    }
  };
}

// Middleware para verificar que sea admin
function soloAdmin(req, res, next) {
  if (req.usuario.rol_nombre !== 'administrador') {
    return res.status(403).json({
      success: false,
      mensaje: 'Solo administradores pueden realizar esta acción'
    });
  }
  next();
}

// Función para generar token
function generarToken(usuario) {
  return jwt.sign(
    {
      userId: usuario.id,
      email: usuario.email,
      rol: usuario.rol_nombre
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

module.exports = {
  verificarToken,
  verificarPermiso,
  soloAdmin,
  generarToken,
  JWT_SECRET
};