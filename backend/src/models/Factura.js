const db = require('../config/database');
const { generarConsecutivo, generarClave } = require('../utils/hacienda');

class Factura {
  static async crear(facturaData, detalles) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Generar consecutivo y clave
      const consecutivo = await generarConsecutivo(facturaData.compania_id, facturaData.tipo_documento);
      const clave = generarClave(facturaData, consecutivo);
      
      // Insertar factura
      const queryFactura = `
        INSERT INTO facturas (
          compania_id, numero_consecutivo, clave, tipo_documento, cliente_id,
          fecha_emision, tipo_venta, condicion_venta, plazo_credito,
          medio_pago, subtotal, descuento, impuesto, exoneracion, total
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING *
      `;
      
      const valuesFactura = [
        facturaData.compania_id,
        consecutivo,
        clave,
        facturaData.tipo_documento,
        facturaData.cliente_id,
        facturaData.fecha_emision || new Date(),
        facturaData.tipo_venta,
        facturaData.condicion_venta,
        facturaData.plazo_credito,
        facturaData.medio_pago,
        facturaData.subtotal,
        facturaData.descuento || 0,
        facturaData.impuesto,
        facturaData.exoneracion || 0,
        facturaData.total
      ];
      
      const resultFactura = await client.query(queryFactura, valuesFactura);
      const factura = resultFactura.rows[0];
      
      // Insertar detalles
      for (let i = 0; i < detalles.length; i++) {
        const detalle = detalles[i];
        const queryDetalle = `
          INSERT INTO factura_detalle (
            factura_id, numero_linea, articulo_id, codigo_articulo,
            descripcion, codigo_cabys, cantidad, unidad_medida,
            precio_unitario, monto_total, subtotal, descuento,
            base_imponible, tarifa_impuesto, monto_impuesto, monto_total_linea,
            exoneracion_tipo_documento, exoneracion_numero_documento,
            exoneracion_institucion, exoneracion_porcentaje, exoneracion_monto
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
          RETURNING id
        `;
        
        const valuesDetalle = [
          factura.id,
          detalle.numero_linea,
          detalle.articulo_id,
          detalle.codigo_articulo,
          detalle.descripcion,
          detalle.codigo_cabys,
          detalle.cantidad,
          detalle.unidad_medida,
          detalle.precio_unitario,
          detalle.monto_total,
          detalle.subtotal,
          detalle.descuento || 0,
          detalle.base_imponible,
          detalle.tarifa_impuesto,
          detalle.monto_impuesto,
          detalle.monto_total_linea,
          // Campos de exoneración
          detalle.exoneracion ? detalle.exoneracion.tipo_documento : null,
          detalle.exoneracion ? detalle.exoneracion.numero_documento : null,
          detalle.exoneracion ? detalle.exoneracion.nombre_institucion : null,
          detalle.exoneracion ? detalle.exoneracion.porcentaje_compra : null,
          detalle.exoneracion ? detalle.exoneracion.monto_impuesto : null
        ];
        
        await client.query(queryDetalle, valuesDetalle);
      }
      
      // Si es crédito, crear cuenta por cobrar
      if (facturaData.condicion_venta === '02') {
        const fechaVencimiento = new Date(facturaData.fecha_emision);
        fechaVencimiento.setDate(fechaVencimiento.getDate() + (facturaData.plazo_credito || 30));
        
        const queryCxC = `
          INSERT INTO cuentas_por_cobrar (
            compania_id, factura_id, cliente_id, monto_original, 
            saldo_pendiente, fecha_vencimiento
          ) VALUES ($1, $2, $3, $4, $5, $6)
        `;
        
        await client.query(queryCxC, [
          facturaData.compania_id,
          factura.id,
          facturaData.cliente_id,
          facturaData.total,
          facturaData.total,
          fechaVencimiento
        ]);
      }
      
      await client.query('COMMIT');
      return factura;
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async obtenerPorCompania(companiaId, filtros = {}) {
    let query = `
      SELECT f.*, c.nombre as cliente_nombre, c.cedula as cliente_cedula
      FROM facturas f
      LEFT JOIN clientes c ON f.cliente_id = c.id
      WHERE f.compania_id = $1 AND f.activo = true
    `;
    const params = [companiaId];
    let paramCount = 2;

    if (filtros.estado_hacienda) {
      query += ` AND f.estado_hacienda = $${paramCount}`;
      params.push(filtros.estado_hacienda);
      paramCount++;
    }

    if (filtros.fecha_desde) {
      query += ` AND f.fecha_emision >= $${paramCount}`;
      params.push(filtros.fecha_desde);
      paramCount++;
    }

    if (filtros.fecha_hasta) {
      query += ` AND f.fecha_emision <= $${paramCount}`;
      params.push(filtros.fecha_hasta);
      paramCount++;
    }

    if (filtros.cliente_id) {
      query += ` AND f.cliente_id = $${paramCount}`;
      params.push(filtros.cliente_id);
      paramCount++;
    }

    if (filtros.numero_consecutivo) {
      query += ` AND f.numero_consecutivo ILIKE $${paramCount}`;
      params.push(`%${filtros.numero_consecutivo}%`);
      paramCount++;
    }

    query += ' ORDER BY f.fecha_emision DESC';

    const result = await db.query(query, params);
    return result.rows;
  }

  static async obtenerPorId(id) {
    const query = `
      SELECT f.*, c.*,
        json_agg(
          json_build_object(
            'id', fd.id,
            'numero_linea', fd.numero_linea,
            'codigo_articulo', fd.codigo_articulo,
            'descripcion', fd.descripcion,
            'cantidad', fd.cantidad,
            'precio_unitario', fd.precio_unitario,
            'monto_total_linea', fd.monto_total_linea,
            'monto_impuesto', fd.monto_impuesto,
            'exoneracion', CASE 
              WHEN fd.exoneracion_numero_documento IS NOT NULL THEN
                json_build_object(
                  'tipo_documento', fd.exoneracion_tipo_documento,
                  'numero_documento', fd.exoneracion_numero_documento,
                  'nombre_institucion', fd.exoneracion_institucion,
                  'porcentaje', fd.exoneracion_porcentaje,
                  'monto', fd.exoneracion_monto
                )
              ELSE NULL
            END
          ) ORDER BY fd.numero_linea
        ) as detalles
      FROM facturas f
      LEFT JOIN clientes c ON f.cliente_id = c.id
      LEFT JOIN factura_detalle fd ON f.id = fd.factura_id
      WHERE f.id = $1
      GROUP BY f.id, c.id
    `;
    
    const result = await db.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = Factura;