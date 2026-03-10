const CuentaPorCobrar = require('../models/CuentaPorCobrar');

const cuentasPorCobrarController = {
  async obtenerTodas(req, res) {
    try {
      const companiaId = req.query.compania_id;
      const filtros = {
        estado: req.query.estado,
        cliente_id: req.query.cliente_id
      };
      
      const cuentas = await CuentaPorCobrar.obtenerPorCompania(companiaId, filtros);
      res.json({ success: true, data: cuentas });
    } catch (error) {
      res.status(500).json({ success: false, mensaje: error.message });
    }
  },

  async obtenerPorId(req, res) {
  try {
  
    const cuenta = await CuentaPorCobrar.obtenerPorId(req.params.id);

    
    if (!cuenta) {
      return res.status(404).json({ success: false, mensaje: 'Cuenta no encontrada' });
    }
    res.json({ success: true, data: cuenta });
  } catch (error) {
    console.error('ERROR COMPLETO:', error);
    res.status(500).json({ success: false, mensaje: error.message });
  }
},

  async registrarAbono(req, res) {
    try {
      const { id } = req.params;
      const abono = await CuentaPorCobrar.registrarAbono(id, req.body);
      
      res.status(201).json({
        success: true,
        data: abono,
        mensaje: 'Abono registrado exitosamente'
      });
    } catch (error) {
      res.status(500).json({ success: false, mensaje: error.message });
    }
  },

  async obtenerResumen(req, res) {
    try {
      const companiaId = req.query.compania_id;
      const resumen = await CuentaPorCobrar.obtenerResumenPorCompania(companiaId);
      res.json({ success: true, data: resumen });
    } catch (error) {
      res.status(500).json({ success: false, mensaje: error.message });
    }
  }
};

module.exports = cuentasPorCobrarController;
