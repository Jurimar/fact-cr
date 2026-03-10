const db = require('../config/database');

class CuentaPorCobrar {
  static async obtenerPorCompania(companiaId, filtros = {}) {
    let query = `
      SELECT cxc.*, 
        c.nombre as cliente_nombre, 
        c.cedula as cliente_cedula,
        f.numero_consecutivo,
        f.fecha_emision as fecha_factura,
        (SELECT MAX(a.fecha_pago) 
         FROM abonos a 
         WHERE a.cuenta_por_cobrar_id = cxc.id) as fecha_ultimo_pago
      FROM cuentas_por_cobrar cxc
      LEFT JOIN clientes c ON cxc.cliente_id = c.id
      LEFT JOIN facturas f ON cxc.factura_id = f.id
      WHERE cxc.compania_id = $1
    `;
    const params = [companiaId];
    let paramCount = 2;

    if (filtros.estado) {
      query += ` AND cxc.estado = $${paramCount}`;
      params.push(filtros.estado);
      paramCount++;
    }

    if (filtros.cliente_id) {
      query += ` AND cxc.cliente_id = $${paramCount}`;
      params.push(filtros.cliente_id);
      paramCount++;
    }

    query += ' ORDER BY cxc.fecha_vencimiento ASC';

    const result = await db.query(query, params);
    return result.rows;
  }

  static async obtenerPorId(id) {
  const query = `
    SELECT 
      cxc.*, 
      c.nombre as cliente_nombre, 
      c.cedula as cliente_cedula,
      f.numero_consecutivo,
      f.fecha_emision as fecha_factura,
      COALESCE(
        json_agg(
          json_build_object(
            'id', a.id,
            'monto', a.monto,
            'fecha_pago', a.fecha_pago,
            'medio_pago', a.medio_pago,
            'referencia', a.referencia,
            'notas', a.notas,
            'fecha_registro', a.fecha_registro
          ) ORDER BY a.fecha_pago DESC
        ) FILTER (WHERE a.id IS NOT NULL),
        '[]'
      ) as abonos
    FROM cuentas_por_cobrar cxc
    LEFT JOIN clientes c ON cxc.cliente_id = c.id
    LEFT JOIN facturas f ON cxc.factura_id = f.id
    LEFT JOIN abonos a ON cxc.id = a.cuenta_por_cobrar_id
    WHERE cxc.id = $1
    GROUP BY cxc.id, c.id, f.id, c.nombre, c.cedula, f.numero_consecutivo, f.fecha_emision
  `;
  
  const result = await db.query(query, [id]);
  return result.rows[0];
}

  static async registrarAbono(cuentaId, abonoData) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const queryCuenta = 'SELECT * FROM cuentas_por_cobrar WHERE id = $1';
      const resultCuenta = await client.query(queryCuenta, [cuentaId]);
      const cuenta = resultCuenta.rows[0];
      
      if (!cuenta) {
        throw new Error('Cuenta por cobrar no encontrada');
      }
      
      if (parseFloat(abonoData.monto) > parseFloat(cuenta.saldo_pendiente)) {
        throw new Error('El monto del abono excede el saldo pendiente');
      }
      
      const queryAbono = `
        INSERT INTO abonos (
          cuenta_por_cobrar_id, factura_id, fecha_pago,
          monto, medio_pago, referencia, notas, usuario_registro
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
      `;
      
      const valuesAbono = [
        cuentaId,
        cuenta.factura_id,
        abonoData.fecha_pago || new Date(),
        abonoData.monto,
        abonoData.medio_pago,
        abonoData.referencia,
        abonoData.notas,
        abonoData.usuario_registro || 'Sistema'
      ];
      
      const resultAbono = await client.query(queryAbono, valuesAbono);
      
      const nuevoSaldo = parseFloat(cuenta.saldo_pendiente) - parseFloat(abonoData.monto);
      const nuevoEstado = nuevoSaldo === 0 ? 'pagada' : cuenta.estado;
      
      const queryUpdate = `
        UPDATE cuentas_por_cobrar SET
          saldo_pendiente = $1,
          estado = $2
        WHERE id = $3
      `;
      
      await client.query(queryUpdate, [nuevoSaldo, nuevoEstado, cuentaId]);
      
      await client.query('COMMIT');
      return resultAbono.rows[0];
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async obtenerResumenPorCompania(companiaId) {
    const query = `
      SELECT 
        COUNT(*) FILTER (WHERE estado = 'pendiente') as total_pendientes,
        COUNT(*) FILTER (WHERE estado = 'vencida') as total_vencidas,
        COUNT(*) FILTER (WHERE estado = 'pagada') as total_pagadas,
        COALESCE(SUM(saldo_pendiente) FILTER (WHERE estado = 'pendiente'), 0) as monto_pendiente,
        COALESCE(SUM(saldo_pendiente) FILTER (WHERE estado = 'vencida'), 0) as monto_vencido
      FROM cuentas_por_cobrar
      WHERE compania_id = $1
    `;
    
    const result = await db.query(query, [companiaId]);
    return result.rows[0];
  }
}

module.exports = CuentaPorCobrar;