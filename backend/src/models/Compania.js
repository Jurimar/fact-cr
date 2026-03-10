const db = require('../config/database');
const bcrypt = require('bcryptjs');

class Compania {
  static async crear(companiaData) {
    const query = `
      INSERT INTO companias (
        nombre_comercial, razon_social, cedula_juridica, tipo_identificacion,
        provincia, canton, distrito, barrio, otras_senas,
        telefono, codigo_pais_tel, correo_electronico, sitio_web,
        actividad_economica, usuario_hacienda, password_hacienda,
        ambiente_hacienda, logo_url, color_primario, color_secundario
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      RETURNING *
    `;
    
    const hashedPassword = companiaData.password_hacienda 
      ? await bcrypt.hash(companiaData.password_hacienda, 10)
      : null;
    
    const values = [
      companiaData.nombre_comercial,
      companiaData.razon_social,
      companiaData.cedula_juridica,
      companiaData.tipo_identificacion || '02',
      companiaData.provincia,
      companiaData.canton,
      companiaData.distrito,
      companiaData.barrio,
      companiaData.otras_senas,
      companiaData.telefono,
      companiaData.codigo_pais_tel || '506',
      companiaData.correo_electronico,
      companiaData.sitio_web,
      companiaData.actividad_economica,
      companiaData.usuario_hacienda,
      hashedPassword,
      companiaData.ambiente_hacienda || 'stag',
      companiaData.logo_url,
      companiaData.color_primario || '#1e40af',
      companiaData.color_secundario || '#3b82f6'
    ];
    
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async obtenerTodas() {
    const query = 'SELECT * FROM companias WHERE activo = true ORDER BY nombre_comercial';
    const result = await db.query(query);
    return result.rows;
  }

  static async obtenerPorId(id) {
    const query = 'SELECT * FROM companias WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async actualizar(id, companiaData) {
    let hashedPassword = undefined;
    if (companiaData.password_hacienda) {
      hashedPassword = await bcrypt.hash(companiaData.password_hacienda, 10);
    }
    
    const query = `
      UPDATE companias SET
        nombre_comercial = COALESCE($1, nombre_comercial),
        razon_social = COALESCE($2, razon_social),
        provincia = COALESCE($3, provincia),
        telefono = COALESCE($4, telefono),
        correo_electronico = COALESCE($5, correo_electronico),
        actividad_economica = COALESCE($6, actividad_economica),
        usuario_hacienda = COALESCE($7, usuario_hacienda),
        password_hacienda = COALESCE($8, password_hacienda),
        ambiente_hacienda = COALESCE($9, ambiente_hacienda)
      WHERE id = $10
      RETURNING *
    `;
    
    const values = [
      companiaData.nombre_comercial,
      companiaData.razon_social,
      companiaData.provincia,
      companiaData.telefono,
      companiaData.correo_electronico,
      companiaData.actividad_economica,
      companiaData.usuario_hacienda,
      hashedPassword,
      companiaData.ambiente_hacienda,
      id
    ];
    
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async actualizarConsecutivo(id, tipo, consecutivo) {
    const campos = {
      'fe': 'consecutivo_fe',
      'te': 'consecutivo_te',
      'nc': 'consecutivo_nc',
      'nd': 'consecutivo_nd'
    };
    
    const campo = campos[tipo];
    if (!campo) throw new Error('Tipo de consecutivo inválido');
    
    const query = `UPDATE companias SET ${campo} = $1 WHERE id = $2 RETURNING *`;
    const result = await db.query(query, [consecutivo, id]);
    return result.rows[0];
  }

  static async obtenerConfiguracionHacienda(id) {
    const query = `
      SELECT cedula_juridica, nombre_comercial, actividad_economica,
             usuario_hacienda, ambiente_hacienda
      FROM companias WHERE id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  }
}
module.exports = Compania; 