const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { verificarToken, verificarPermiso } = require('../middleware/auth');

// Todas las rutas requieren autenticación
router.use(verificarToken);

// GET /api/exoneraciones - Listar exoneraciones
router.get('/', async (req, res) => {
  try {
    const { compania_id, cliente_id, activo, vigente } = req.query;

    let query = `
      SELECT e.*, 
             c.nombre as cliente_nombre,
             c.cedula as cliente_cedula,
             (SELECT COUNT(*) FROM exoneracion_articulos ea WHERE ea.exoneracion_id = e.id) as total_articulos
      FROM exoneraciones e
      INNER JOIN clientes c ON e.cliente_id = c.id
      WHERE 1=1
    `;

    const params = [];
    let paramCount = 1;

    if (compania_id) {
      query += ` AND e.compania_id = $${paramCount}`;
      params.push(compania_id);
      paramCount++;
    }

    if (cliente_id) {
      query += ` AND e.cliente_id = $${paramCount}`;
      params.push(cliente_id);
      paramCount++;
    }

    if (activo !== undefined) {
      query += ` AND e.activo = $${paramCount}`;
      params.push(activo === 'true');
      paramCount++;
    }

    if (vigente === 'true') {
      query += ` AND CURRENT_DATE BETWEEN e.fecha_inicio AND e.fecha_vencimiento`;
    }

    query += ' ORDER BY e.created_at DESC';

    const result = await db.query(query, params);

    // Calcular estado de vigencia
    const exoneraciones = result.rows.map(e => ({
      ...e,
      vigente: new Date() >= new Date(e.fecha_inicio) && new Date() <= new Date(e.fecha_vencimiento),
      dias_para_vencer: Math.ceil((new Date(e.fecha_vencimiento) - new Date()) / (1000 * 60 * 60 * 24))
    }));

    res.json({
      success: true,
      data: exoneraciones
    });

  } catch (error) {
    console.error('Error al listar exoneraciones:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al obtener exoneraciones'
    });
  }
});

// GET /api/exoneraciones/:id - Obtener una exoneración con artículos
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Obtener exoneración
    const exoneracion = await db.query(
      `SELECT e.*, 
              c.nombre as cliente_nombre,
              c.cedula as cliente_cedula,
              c.correo as cliente_correo
       FROM exoneraciones e
       INNER JOIN clientes c ON e.cliente_id = c.id
       WHERE e.id = $1`,
      [id]
    );

    if (exoneracion.rows.length === 0) {
      return res.status(404).json({
        success: false,
        mensaje: 'Exoneración no encontrada'
      });
    }

    // Obtener artículos exonerados
    const articulos = await db.query(
      `SELECT ea.*, a.codigo, a.descripcion, a.precio_unitario
       FROM exoneracion_articulos ea
       INNER JOIN articulos a ON ea.articulo_id = a.id
       WHERE ea.exoneracion_id = $1
       ORDER BY a.descripcion`,
      [id]
    );

    const data = {
      ...exoneracion.rows[0],
      articulos: articulos.rows,
      vigente: new Date() >= new Date(exoneracion.rows[0].fecha_inicio) && 
               new Date() <= new Date(exoneracion.rows[0].fecha_vencimiento)
    };

    res.json({
      success: true,
      data
    });

  } catch (error) {
    console.error('Error al obtener exoneración:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al obtener exoneración'
    });
  }
});

// POST /api/exoneraciones - Crear exoneración
router.post('/', verificarPermiso('config'), async (req, res) => {
  const client = await db.pool.connect();

  try {
    const {
      compania_id,
      cliente_id,
      tipo_documento,
      numero_documento,
      nombre_institucion,
      fecha_emision,
      porcentaje_exoneracion,
      fecha_inicio,
      fecha_vencimiento,
      notas,
      articulos // Array de IDs o array de {articulo_id, porcentaje_especifico}
    } = req.body;

    // Validaciones
    if (!cliente_id || !tipo_documento || !numero_documento || !nombre_institucion) {
      return res.status(400).json({
        success: false,
        mensaje: 'Faltan datos requeridos'
      });
    }

    if (!articulos || articulos.length === 0) {
      return res.status(400).json({
        success: false,
        mensaje: 'Debe seleccionar al menos un artículo'
      });
    }

    await client.query('BEGIN');

    // Insertar exoneración
    const result = await client.query(
      `INSERT INTO exoneraciones (
        compania_id, cliente_id, tipo_documento, numero_documento, nombre_institucion,
        fecha_emision, porcentaje_exoneracion, fecha_inicio, fecha_vencimiento, notas
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id`,
      [
        compania_id, cliente_id, tipo_documento, numero_documento, nombre_institucion,
        fecha_emision, porcentaje_exoneracion, fecha_inicio, fecha_vencimiento, notas
      ]
    );

    const exoneracionId = result.rows[0].id;

    // Insertar artículos exonerados
    for (const item of articulos) {
      const articuloId = typeof item === 'object' ? item.articulo_id : item;
      const porcentajeEspecifico = typeof item === 'object' ? item.porcentaje_especifico : null;

      await client.query(
        `INSERT INTO exoneracion_articulos (exoneracion_id, articulo_id, porcentaje_especifico)
         VALUES ($1, $2, $3)`,
        [exoneracionId, articuloId, porcentajeEspecifico]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      mensaje: 'Exoneración creada exitosamente',
      data: { id: exoneracionId }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al crear exoneración:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al crear exoneración'
    });
  } finally {
    client.release();
  }
});

// PUT /api/exoneraciones/:id - Actualizar exoneración
router.put('/:id', verificarPermiso('config'), async (req, res) => {
  const client = await db.pool.connect();

  try {
    const { id } = req.params;
    const {
      tipo_documento,
      numero_documento,
      nombre_institucion,
      fecha_emision,
      porcentaje_exoneracion,
      fecha_inicio,
      fecha_vencimiento,
      activo,
      notas,
      articulos
    } = req.body;

    await client.query('BEGIN');

    // Actualizar exoneración
    await client.query(
      `UPDATE exoneraciones SET
        tipo_documento = COALESCE($1, tipo_documento),
        numero_documento = COALESCE($2, numero_documento),
        nombre_institucion = COALESCE($3, nombre_institucion),
        fecha_emision = COALESCE($4, fecha_emision),
        porcentaje_exoneracion = COALESCE($5, porcentaje_exoneracion),
        fecha_inicio = COALESCE($6, fecha_inicio),
        fecha_vencimiento = COALESCE($7, fecha_vencimiento),
        activo = COALESCE($8, activo),
        notas = COALESCE($9, notas)
      WHERE id = $10`,
      [
        tipo_documento, numero_documento, nombre_institucion, fecha_emision,
        porcentaje_exoneracion, fecha_inicio, fecha_vencimiento, activo, notas, id
      ]
    );

    // Si se proporcionan artículos, actualizar
    if (articulos && Array.isArray(articulos)) {
      // Eliminar artículos existentes
      await client.query('DELETE FROM exoneracion_articulos WHERE exoneracion_id = $1', [id]);

      // Insertar nuevos artículos
      for (const item of articulos) {
        const articuloId = typeof item === 'object' ? item.articulo_id : item;
        const porcentajeEspecifico = typeof item === 'object' ? item.porcentaje_especifico : null;

        await client.query(
          `INSERT INTO exoneracion_articulos (exoneracion_id, articulo_id, porcentaje_especifico)
           VALUES ($1, $2, $3)`,
          [id, articuloId, porcentajeEspecifico]
        );
      }
    }

    await client.query('COMMIT');

    res.json({
      success: true,
      mensaje: 'Exoneración actualizada exitosamente'
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al actualizar exoneración:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al actualizar exoneración'
    });
  } finally {
    client.release();
  }
});

// DELETE /api/exoneraciones/:id - Eliminar exoneración
router.delete('/:id', verificarPermiso('config'), async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      'DELETE FROM exoneraciones WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        mensaje: 'Exoneración no encontrada'
      });
    }

    res.json({
      success: true,
      mensaje: 'Exoneración eliminada exitosamente'
    });

  } catch (error) {
    console.error('Error al eliminar exoneración:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al eliminar exoneración'
    });
  }
});

// GET /api/exoneraciones/cliente/:clienteId/vigentes - Obtener exoneraciones vigentes de un cliente
router.get('/cliente/:clienteId/vigentes', async (req, res) => {
  try {
    const { clienteId } = req.params;

    const result = await db.query(
      `SELECT e.*, 
              array_agg(ea.articulo_id) as articulos_ids
       FROM exoneraciones e
       LEFT JOIN exoneracion_articulos ea ON e.id = ea.exoneracion_id
       WHERE e.cliente_id = $1 
         AND e.activo = true
         AND CURRENT_DATE BETWEEN e.fecha_inicio AND e.fecha_vencimiento
       GROUP BY e.id`,
      [clienteId]
    );

    res.json({
      success: true,
      data: result.rows
    });

  } catch (error) {
    console.error('Error al obtener exoneraciones vigentes:', error);
    res.status(500).json({
      success: false,
      mensaje: 'Error al obtener exoneraciones vigentes'
    });
  }
});

module.exports = router;