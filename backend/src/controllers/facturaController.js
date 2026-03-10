const Factura = require('../models/Factura');
const { construirXML } = require('../utils/hacienda');
const { generarPDF } = require('../utils/pdf');

const facturaController = {
  async crear(req, res) {
    try {
      const { factura, detalles } = req.body;
      
      if (!detalles || detalles.length === 0) {
        return res.status(400).json({
          success: false,
          mensaje: 'La factura debe tener al menos un detalle'
        });
      }
      
      const nuevaFactura = await Factura.crear(factura, detalles);
      
      res.status(201).json({
        success: true,
        data: nuevaFactura,
        mensaje: 'Factura creada exitosamente'
      });
    } catch (error) {
      console.error('Error al crear factura:', error);
      res.status(500).json({
        success: false,
        mensaje: error.message
      });
    }
  },

  async obtenerTodas(req, res) {
    try {
      const companiaId = req.query.compania_id;
      const filtros = {
        estado_hacienda: req.query.estado_hacienda,
        fecha_desde: req.query.fecha_desde,
        fecha_hasta: req.query.fecha_hasta,
        cliente_id: req.query.cliente_id,
        numero_consecutivo: req.query.numero_consecutivo
      };
      
      const facturas = await Factura.obtenerPorCompania(companiaId, filtros);
      res.json({
        success: true,
        data: facturas
      });
    } catch (error) {
      console.error('Error al obtener facturas:', error);
      res.status(500).json({
        success: false,
        mensaje: error.message
      });
    }
  },

  async obtenerPorId(req, res) {
    try {
      const factura = await Factura.obtenerPorId(req.params.id);
      if (!factura) {
        return res.status(404).json({
          success: false,
          mensaje: 'Factura no encontrada'
        });
      }
      res.json({
        success: true,
        data: factura
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        mensaje: error.message
      });
    }
  },

  async descargarXML(req, res) {
    try {
      const factura = await Factura.obtenerPorId(req.params.id);
      
      if (!factura) {
        return res.status(404).json({
          success: false,
          mensaje: 'Factura no encontrada'
        });
      }

      // Si ya tiene XML guardado, usarlo
      if (factura.xml_enviado) {
        res.setHeader('Content-Type', 'application/xml');
        res.setHeader('Content-Disposition', `attachment; filename="${factura.numero_consecutivo}.xml"`);
        return res.send(factura.xml_enviado);
      }

      // Si no, generarlo
      const xml = construirXML(factura, factura.detalles, factura);
      
      res.setHeader('Content-Type', 'application/xml');
      res.setHeader('Content-Disposition', `attachment; filename="${factura.numero_consecutivo}.xml"`);
      res.send(xml);
      
    } catch (error) {
      console.error('Error al generar XML:', error);
      res.status(500).json({
        success: false,
        mensaje: error.message
      });
    }
  },

  async descargarPDF(req, res) {
    try {
      const factura = await Factura.obtenerPorId(req.params.id);
      
      if (!factura) {
        return res.status(404).json({
          success: false,
          mensaje: 'Factura no encontrada'
        });
      }

      const pdfBuffer = await generarPDF(factura);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${factura.numero_consecutivo}.pdf"`);
      res.send(pdfBuffer);
      
    } catch (error) {
      console.error('Error al generar PDF:', error);
      res.status(500).json({
        success: false,
        mensaje: error.message
      });
    }
  }
};

module.exports = facturaController;