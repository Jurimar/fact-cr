const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../config/database');
const { verificarToken, soloAdmin, verificarPermiso } = require('../middleware/auth');

// Todas las rutas requieren autenticación
router.use(verificarToken);

// GET /api/usuarios - Listar usuarios
router.get('/', verificarPermiso('usuarios'), async (req, res) => {
  try {
    const { compania_id } = req.query;

    let query = `
      SELECT u.id, u.compania_id, u.nombre_completo, u.email, u.username, 
             u.cedula, u.telefono, u.activo, u.ultimo_acceso, u.created_at,
             r.id as rol_id, r.nombre as rol_nombre, r.descripcion as rol_descripcion,
             c.nombre_comercial as compania_nombre
      FROM usuarios u
      INNER JOIN roles r ON u.rol_id = r.id
      LEFT JOIN companias c ON u.compania_id = c.id
    `;

    const params = [];
    
    if (compania_id) {
      query += ' WHERE u.compania_id = $1';
      params.push(compania_id);
    }

    query += ' ORDER BY u.created_at DESC';

    const result = await db.query(query, params);

    res.json({
      success: true,
      data: result.rows
    });

  } catch (error) {
    console.error('Error al listar usuarios:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al obtener usuarios'
    });
  }
});

// GET /api/usuarios/:id - Obtener un usuario
router.get('/:id', verificarPermiso('usuarios'), async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `SELECT u.id, u.compania_id, u.nombre_completo, u.email, u.username, 
              u.cedula, u.telefono, u.activo, u.ultimo_acceso, u.created_at,
              r.id as rol_id, r.nombre as rol_nombre, r.descripcion as rol_descripcion,
              c.nombre_comercial as compania_nombre
       FROM usuarios u
       INNER JOIN roles r ON u.rol_id = r.id
       LEFT JOIN companias c ON u.compania_id = c.id
       WHERE u.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        mensaje: 'Usuario no encontrado'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });

  } catch (error) {
    console.error('Error al obtener usuario:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al obtener usuario'
    });
  }
});

// POST /api/usuarios - Crear usuario
router.post('/', soloAdmin, async (req, res) => {
  const client = await db.pool.connect();

  try {
    const {
      compania_id,
      rol_id,
      nombre_completo,
      email,
      username,
      password,
      cedula,
      telefono
    } = req.body;

    // Validaciones
    if (!nombre_completo || !email || !username || !password || !rol_id) {
      return res.status(400).json({
        success: false,
        mensaje: 'Todos los campos obligatorios deben ser proporcionados'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        mensaje: 'La contraseña debe tener al menos 6 caracteres'
      });
    }

    // Verificar si el email o username ya existe
    const existe = await client.query(
      'SELECT id FROM usuarios WHERE email = $1 OR username = $2',
      [email, username]
    );

    if (existe.rows.length > 0) {
      return res.status(400).json({
        success: false,
        mensaje: 'El email o nombre de usuario ya está en uso'
      });
    }

    await client.query('BEGIN');

    // Hash de contraseña
    const passwordHash = await bcrypt.hash(password, 10);

    // Insertar usuario
    const result = await client.query(
      `INSERT INTO usuarios (
        compania_id, rol_id, nombre_completo, email, username, 
        password_hash, cedula, telefono
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, nombre_completo, email, username, rol_id, compania_id`,
      [compania_id, rol_id, nombre_completo, email, username, passwordHash, cedula, telefono]
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      mensaje: 'Usuario creado exitosamente',
      data: result.rows[0]
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al crear usuario:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al crear usuario'
    });
  } finally {
    client.release();
  }
});

// PUT /api/usuarios/:id - Actualizar usuario
router.put('/:id', soloAdmin, async (req, res) => {
  const client = await db.pool.connect();

  try {
    const { id } = req.params;
    const {
      compania_id,
      rol_id,
      nombre_completo,
      email,
      username,
      cedula,
      telefono,
      activo
    } = req.body;

    // Verificar que el usuario existe
    const usuarioExiste = await client.query(
      'SELECT id FROM usuarios WHERE id = $1',
      [id]
    );

    if (usuarioExiste.rows.length === 0) {
      return res.status(404).json({
        success: false,
        mensaje: 'Usuario no encontrado'
      });
    }

    // Verificar si el email o username ya existe en otro usuario
    const existe = await client.query(
      'SELECT id FROM usuarios WHERE (email = $1 OR username = $2) AND id != $3',
      [email, username, id]
    );

    if (existe.rows.length > 0) {
      return res.status(400).json({
        success: false,
        mensaje: 'El email o nombre de usuario ya está en uso por otro usuario'
      });
    }

    await client.query('BEGIN');

    const result = await client.query(
      `UPDATE usuarios SET
        compania_id = COALESCE($1, compania_id),
        rol_id = COALESCE($2, rol_id),
        nombre_completo = COALESCE($3, nombre_completo),
        email = COALESCE($4, email),
        username = COALESCE($5, username),
        cedula = COALESCE($6, cedula),
        telefono = COALESCE($7, telefono),
        activo = COALESCE($8, activo),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $9
      RETURNING id, nombre_completo, email, username, rol_id, compania_id, activo`,
      [compania_id, rol_id, nombre_completo, email, username, cedula, telefono, activo, id]
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      mensaje: 'Usuario actualizado exitosamente',
      data: result.rows[0]
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al actualizar usuario:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al actualizar usuario'
    });
  } finally {
    client.release();
  }
});

// PUT /api/usuarios/:id/reset-password - Resetear contraseña
router.put('/:id/reset-password', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        mensaje: 'La contraseña debe tener al menos 6 caracteres'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await db.query(
      `UPDATE usuarios SET 
        password_hash = $1, 
        intentos_fallidos = 0,
        bloqueado_hasta = NULL,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $2`,
      [passwordHash, id]
    );

    res.json({
      success: true,
      mensaje: 'Contraseña restablecida exitosamente'
    });

  } catch (error) {
    console.error('Error al resetear contraseña:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al resetear contraseña'
    });
  }
});

// DELETE /api/usuarios/:id - Eliminar usuario
router.delete('/:id', soloAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // No permitir eliminar el propio usuario
    if (parseInt(id) === req.usuario.id) {
      return res.status(400).json({
        success: false,
        mensaje: 'No puedes eliminar tu propio usuario'
      });
    }

    const result = await db.query(
      'DELETE FROM usuarios WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        mensaje: 'Usuario no encontrado'
      });
    }

    res.json({
      success: true,
      mensaje: 'Usuario eliminado exitosamente'
    });

  } catch (error) {
    console.error('Error al eliminar usuario:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al eliminar usuario'
    });
  }
});

// GET /api/usuarios/roles - Listar roles disponibles
router.get('/roles/listar', async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, nombre, descripcion, permisos FROM roles WHERE activo = true ORDER BY nombre'
    );

    res.json({
      success: true,
      data: result.rows
    });

  } catch (error) {
    console.error('Error al listar roles:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al obtener roles'
    });
  }
});

module.exports = router;