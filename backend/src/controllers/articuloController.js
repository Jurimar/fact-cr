const Articulo = require('../models/Articulo');

const articuloController = {
  async crear(req, res) {
    try {
      const articulo = await Articulo.crear(req.body);
      res.status(201).json({ success: true, data: articulo });
    } catch (error) {
      console.error('Error al crear artículo:', error);
      res.status(500).json({ success: false, mensaje: error.message });
    }
  },

  async obtenerTodos(req, res) {
    try {
      const companiaId = req.query.compania_id;
      const articulos = await Articulo.obtenerPorCompania(companiaId);
      res.json({ success: true, data: articulos });
    } catch (error) {
      res.status(500).json({ success: false, mensaje: error.message });
    }
  },

  async obtenerPorId(req, res) {
    try {
      const articulo = await Articulo.obtenerPorId(req.params.id);
      if (!articulo) {
        return res.status(404).json({ success: false, mensaje: 'Artículo no encontrado' });
      }
      res.json({ success: true, data: articulo });
    } catch (error) {
      res.status(500).json({ success: false, mensaje: error.message });
    }
  },

  async actualizar(req, res) {
    try {
      const articulo = await Articulo.actualizar(req.params.id, req.body);
      res.json({ success: true, data: articulo });
    } catch (error) {
      res.status(500).json({ success: false, mensaje: error.message });
    }
  },

  async eliminar(req, res) {
    try {
      await Articulo.eliminar(req.params.id);
      res.json({ success: true, mensaje: 'Artículo eliminado' });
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
      const articulos = await Articulo.buscarPorCompania(q, compania_id);
      res.json({ success: true, data: articulos });
    } catch (error) {
      res.status(500).json({ success: false, mensaje: error.message });
    }
  }
};

module.exports = articuloController;
