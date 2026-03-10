const Cliente = require('../models/Cliente');

const clienteController = {
  async crear(req, res) {
    try {
      const cliente = await Cliente.crear(req.body);
      res.status(201).json({ success: true, data: cliente });
    } catch (error) {
      console.error('Error al crear cliente:', error);
      res.status(500).json({ success: false, mensaje: error.message });
    }
  },

  async obtenerTodos(req, res) {
    try {
      const companiaId = req.query.compania_id;
      const clientes = await Cliente.obtenerPorCompania(companiaId);
      res.json({ success: true, data: clientes });
    } catch (error) {
      res.status(500).json({ success: false, mensaje: error.message });
    }
  },

  async obtenerPorId(req, res) {
    try {
      const cliente = await Cliente.obtenerPorId(req.params.id);
      if (!cliente) {
        return res.status(404).json({ success: false, mensaje: 'Cliente no encontrado' });
      }
      res.json({ success: true, data: cliente });
    } catch (error) {
      res.status(500).json({ success: false, mensaje: error.message });
    }
  },

  async actualizar(req, res) {
    try {
      const cliente = await Cliente.actualizar(req.params.id, req.body);
      res.json({ success: true, data: cliente });
    } catch (error) {
      res.status(500).json({ success: false, mensaje: error.message });
    }
  },

  async eliminar(req, res) {
    try {
      await Cliente.eliminar(req.params.id);
      res.json({ success: true, mensaje: 'Cliente eliminado correctamente' });
    } catch (error) {
      res.status(500).json({ success: false, mensaje: error.message });
    }
  },

  async buscar(req, res) {
    try {
      const { q, compania_id } = req.query;
      if (!q) {
        return res.status(400).json({ success: false, mensaje: 'Parámetro de búsqueda requerido' });
      }
      const clientes = await Cliente.buscarPorCompania(q, compania_id);
      res.json({ success: true, data: clientes });
    } catch (error) {
      res.status(500).json({ success: false, mensaje: error.message });
    }
  }
};

module.exports = clienteController;
