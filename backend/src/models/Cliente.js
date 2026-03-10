const db = require('../config/database');

class Cliente {
  static async crear(clienteData) {
    const query = `
      INSERT INTO clientes (
        compania_id, nombre, cedula, tipo_identificacion, tipo_documento_preferido,
        direccion, provincia, canton, distrito, barrio, otras_senas,
        correo, telefono, codigo_pais_tel, actividad_economica
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *
    `;
    
    const values = [
      clienteData.compania_id,
      clienteData.nombre,
      clienteData.cedula,
      clienteData.tipo_identificacion,
      clienteData.tipo_documento_preferido || '01',
      clienteData.direccion,
      clienteData.provincia,
      clienteData.canton,
      clienteData.distrito,
      clienteData.barrio,
      clienteData.otras_senas,
      clienteData.correo,
      clienteData.telefono,
      clienteData.codigo_pais_tel || '506',
      clienteData.actividad_economica
    ];
    
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async obtenerPorCompania(companiaId) {
    const query = 'SELECT * FROM clientes WHERE compania_id = $1 AND activo = true ORDER BY nombre';
    const result = await db.query(query, [companiaId]);
    return result.rows;
  }

  static async obtenerPorId(id) {
    const query = 'SELECT * FROM clientes WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async actualizar(id, clienteData) {
    const query = `
      UPDATE clientes SET
        nombre = $1, cedula = $2, tipo_identificacion = $3,
        tipo_documento_preferido = $4,
        provincia = $5, canton = $6, distrito = $7,
        barrio = $8, otras_senas = $9, correo = $10, telefono = $11,
        actividad_economica = $12
      WHERE id = $13
      RETURNING *
    `;
    
    const values = [
      clienteData.nombre,
      clienteData.cedula,
      clienteData.tipo_identificacion,
      clienteData.tipo_documento_preferido || '01',
      clienteData.provincia,
      clienteData.canton,
      clienteData.distrito,
      clienteData.barrio,
      clienteData.otras_senas,
      clienteData.correo,
      clienteData.telefono,
      clienteData.actividad_economica,
      id
    ];
    
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async eliminar(id) {
    const query = 'UPDATE clientes SET activo = false WHERE id = $1';
    await db.query(query, [id]);
  }

  static async buscarPorCompania(termino, companiaId) {
    const query = `
      SELECT * FROM clientes 
      WHERE compania_id = $1 AND activo = true 
      AND (nombre ILIKE $2 OR cedula ILIKE $2)
      ORDER BY nombre
      LIMIT 20
    `;
    const result = await db.query(query, [companiaId, `%${termino}%`]);
    return result.rows;
  }
}

module.exports = Cliente;