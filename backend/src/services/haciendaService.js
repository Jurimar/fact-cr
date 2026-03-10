const axios = require('axios');
const { construirXML } = require('../utils/hacienda');
const db = require('../config/database');
const Compania = require('../models/Compania');

class HaciendaService {
  constructor() {
    // URLs de Hacienda
    this.urlAuth = 'https://idp.comprobanteselectronicos.go.cr/auth/realms/rut-stag/protocol/openid-connect/token';
    this.urlRecepcionTest = 'https://api.comprobanteselectronicos.go.cr/recepcion-sandbox/v1/recepcion';
    this.urlRecepcionProd = 'https://api.comprobanteselectronicos.go.cr/recepcion/v1/recepcion';
  }

  async obtenerToken(compania) {
    try {
      const response = await axios.post(this.urlAuth, 
        new URLSearchParams({
          grant_type: 'password',
          client_id: 'api-prod',
          username: compania.usuario_hacienda,
          password: compania.password_hacienda_decrypt // Desencriptado
        }),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        }
      );
      return response.data.access_token;
    } catch (error) {
      console.error('Error al obtener token:', error.response?.data || error.message);
      throw new Error('No se pudo autenticar con Hacienda');
    }
  }

  async enviarFactura(facturaId) {
    try {
      // Obtener factura con detalles y cliente
      const query = `
        SELECT f.*, c.*, comp.*,
          json_agg(
            json_build_object(
              'codigo_articulo', fd.codigo_articulo,
              'descripcion', fd.descripcion,
              'codigo_cabys', fd.codigo_cabys,
              'cantidad', fd.cantidad,
              'unidad_medida', fd.unidad_medida,
              'precio_unitario', fd.precio_unitario,
              'monto_total', fd.monto_total,
              'subtotal', fd.subtotal,
              'descuento', fd.descuento,
              'base_imponible', fd.base_imponible,
              'tarifa_impuesto', fd.tarifa_impuesto,
              'monto_impuesto', fd.monto_impuesto,
              'monto_total_linea', fd.monto_total_linea,
              'tipo_tarifa', '08'
            ) ORDER BY fd.numero_linea
          ) as detalles
        FROM facturas f
        LEFT JOIN clientes c ON f.cliente_id = c.id
        LEFT JOIN companias comp ON f.compania_id = comp.id
        LEFT JOIN factura_detalle fd ON f.id = fd.factura_id
        WHERE f.id = $1
        GROUP BY f.id, c.id, comp.id
      `;
      
      const result = await db.query(query, [facturaId]);
      const factura = result.rows[0];
      
      if (!factura) {
        throw new Error('Factura no encontrada');
      }

      // Obtener configuración de compañía
      const compania = await Compania.obtenerPorId(factura.compania_id);
      
      // Obtener token de autenticación
      const token = await this.obtenerToken(compania);
      
      // Construir XML
      const xml = construirXML(factura, factura.detalles, factura);
      
      // Convertir XML a Base64
      const xmlBase64 = Buffer.from(xml).toString('base64');
      
      // Actualizar estado a procesando
      await db.query(
        'UPDATE facturas SET estado_hacienda = $1 WHERE id = $2',
        ['procesando', facturaId]
      );
      
      // URL según ambiente
      const url = compania.ambiente_hacienda === 'produccion' 
        ? this.urlRecepcionProd 
        : this.urlRecepcionTest;
      
      // Enviar a Hacienda
      const response = await axios.post(
        url,
        {
          clave: factura.clave,
          fecha: factura.fecha_emision,
          emisor: {
            tipoIdentificacion: compania.tipo_identificacion,
            numeroIdentificacion: compania.cedula_juridica
          },
          receptor: {
            tipoIdentificacion: factura.tipo_identificacion,
            numeroIdentificacion: factura.cedula
          },
          comprobanteXml: xmlBase64
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        }
      );

      // Guardar XML enviado y respuesta
      await db.query(
        `UPDATE facturas SET 
          xml_enviado = $1, 
          xml_respuesta = $2,
          estado_hacienda = $3,
          mensaje_hacienda = $4,
          fecha_envio_hacienda = CURRENT_TIMESTAMP
        WHERE id = $5`,
        [
          xml,
          JSON.stringify(response.data),
          'aceptado',
          'Factura aceptada por Hacienda',
          facturaId
        ]
      );

      return {
        success: true,
        mensaje: 'Factura enviada exitosamente',
        data: response.data
      };

    } catch (error) {
      console.error('Error al enviar factura:', error);
      
      const mensajeError = error.response?.data?.message || error.message;
      
      // Actualizar estado a rechazado
      await db.query(
        `UPDATE facturas SET 
          estado_hacienda = $1,
          mensaje_hacienda = $2,
          fecha_envio_hacienda = CURRENT_TIMESTAMP
        WHERE id = $3`,
        ['rechazado', mensajeError, facturaId]
      );

      return {
        success: false,
        mensaje: mensajeError,
        error: error.response?.data || error.message
      };
    }
  }

  async enviarLote(facturasIds) {
    const resultados = [];
    
    for (const facturaId of facturasIds) {
      const resultado = await this.enviarFactura(facturaId);
      resultados.push({
        facturaId,
        ...resultado
      });
      
      // Pequeña pausa entre envíos para no saturar la API
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    return resultados;
  }

  async reprocesarFactura(facturaId) {
    // Resetear estado a pendiente
    await db.query(
      'UPDATE facturas SET estado_hacienda = $1 WHERE id = $2',
      ['pendiente', facturaId]
    );
    
    // Enviar nuevamente
    return await this.enviarFactura(facturaId);
  }

  async verificarEstado(clave) {
    try {
      const response = await axios.get(
        `${this.urlBase}/consulta-clave/${clave}`,
        {
          auth: {
            username: this.usuario,
            password: this.password
          }
        }
      );
      
      return response.data;
    } catch (error) {
      console.error('Error al verificar estado:', error);
      throw error;
    }
  }
}

module.exports = new HaciendaService();