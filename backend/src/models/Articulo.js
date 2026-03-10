const db = require('../config/database');

class Articulo {
  static async crear(articuloData) {
  const query = `
    INSERT INTO articulos (
      compania_id, codigo, descripcion, codigo_cabys, unidad_medida,
      precio_unitario, tipo_precio, aplica_impuesto, tarifa_impuesto, tipo_tarifa
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *
  `;
  
  const values = [
    articuloData.compania_id,
    articuloData.codigo,
    articuloData.descripcion,
    articuloData.codigo_cabys,
    articuloData.unidad_medida || 'Unid',
    articuloData.precio_unitario,
    articuloData.tipo_precio || 'fijo', // ⬅️ AGREGAR
    articuloData.aplica_impuesto !== false,
    articuloData.tarifa_impuesto || 13.00,
    articuloData.tipo_tarifa || '08'
  ];
  
  const result = await db.query(query, values);
  return result.rows[0];
}

  static async obtenerPorCompania(companiaId) {
    const query = 'SELECT * FROM articulos WHERE compania_id = $1 AND activo = true ORDER BY descripcion';
    const result = await db.query(query, [companiaId]);
    return result.rows;
  }

  static async obtenerPorId(id) {
    const query = 'SELECT * FROM articulos WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async actualizar(id, articuloData) {
  const query = `
    UPDATE articulos SET
      codigo = $1, descripcion = $2, codigo_cabys = $3,
      unidad_medida = $4, precio_unitario = $5, tipo_precio = $6,
      aplica_impuesto = $7, tarifa_impuesto = $8, tipo_tarifa = $9
    WHERE id = $10
    RETURNING *
  `;
  
  const values = [
    articuloData.codigo,
    articuloData.descripcion,
    articuloData.codigo_cabys,
    articuloData.unidad_medida,
    articuloData.precio_unitario,
    articuloData.tipo_precio || 'fijo',
    articuloData.aplica_impuesto,
    articuloData.tarifa_impuesto,
    articuloData.tipo_tarifa,
    id
  ];
  
  const result = await db.query(query, values);
  return result.rows[0];
}

  static async eliminar(id) {
    const query = 'UPDATE articulos SET activo = false WHERE id = $1';
    await db.query(query, [id]);
  }

  static async buscarPorCompania(termino, companiaId) {
    const query = `
      SELECT * FROM articulos 
      WHERE compania_id = $1 AND activo = true 
      AND (descripcion ILIKE $2 OR codigo ILIKE $2)
      ORDER BY descripcion
      LIMIT 20
    `;
    const result = await db.query(query, [companiaId, `%${termino}%`]);
    return result.rows;
  }
}

module.exports = Articulo;