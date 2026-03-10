const Compania = require('../models/Compania');
const { pool } = require('../config/database');
const { runMigrations } = require('../config/migrate');

const configController = {
  // Verificar estado de la base de datos
  async verificarBaseDatos(req, res) {
    try {
      await pool.query('SELECT 1');
      
      // Verificar si existen las tablas principales
      const checkTables = await pool.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name IN ('companias', 'usuarios', 'clientes', 'facturas')
      `);
      
      const tablasExisten = checkTables.rows.length === 4;
      
      // Contar compañías registradas
      let totalCompanias = 0;
      if (tablasExisten) {
        const countResult = await pool.query('SELECT COUNT(*) as total FROM companias');
        totalCompanias = parseInt(countResult.rows[0].total);
      }
      
      res.json({
        success: true,
        conexion: true,
        tablasCreadas: tablasExisten,
        totalCompanias,
        requiereConfiguracion: !tablasExisten || totalCompanias === 0
      });
    } catch (error) {
      console.error('Error al verificar base de datos:', error);
      res.status(500).json({
        success: false,
        conexion: false,
        mensaje: 'Error de conexión a la base de datos',
        error: error.message
      });
    }
  },

  // Crear estructura de base de datos
  async crearEstructura(req, res) {
    try {
      console.log('🔨 Iniciando creación de estructura de base de datos...');
      
      await runMigrations();
      
      res.json({
        success: true,
        mensaje: 'Estructura de base de datos creada exitosamente'
      });
    } catch (error) {
      console.error('Error al crear estructura:', error);
      res.status(500).json({
        success: false,
        mensaje: 'Error al crear estructura de base de datos',
        error: error.message
      });
    }
  },

  // Obtener configuración de compañía
  async obtenerConfiguracion(req, res) {
    try {
      const { companiaId } = req.params;
      
      const compania = await Compania.obtenerPorId(companiaId);
      
      if (!compania) {
        return res.status(404).json({
          success: false,
          mensaje: 'Compañía no encontrada'
        });
      }
      
      // No enviar contraseñas al frontend
      delete compania.password_hacienda;
      
      res.json({
        success: true,
        data: compania
      });
    } catch (error) {
      console.error('Error al obtener configuración:', error);
      res.status(500).json({
        success: false,
        mensaje: error.message
      });
    }
  },

  // Crear nueva compañía
  async crearCompania(req, res) {
    try {
      const compania = await Compania.crear(req.body);
      
      // No enviar contraseña en respuesta
      delete compania.password_hacienda;
      
      res.status(201).json({
        success: true,
        mensaje: 'Compañía creada exitosamente',
        data: compania
      });
    } catch (error) {
      console.error('Error al crear compañía:', error);
      
      if (error.code === '23505') { // Duplicate key
        return res.status(400).json({
          success: false,
          mensaje: 'Ya existe una compañía con esa cédula jurídica'
        });
      }
      
      res.status(500).json({
        success: false,
        mensaje: error.message
      });
    }
  },

  // Actualizar configuración de compañía
  async actualizarConfiguracion(req, res) {
    try {
      const { companiaId } = req.params;
      
      const compania = await Compania.actualizar(companiaId, req.body);
      
      if (!compania) {
        return res.status(404).json({
          success: false,
          mensaje: 'Compañía no encontrada'
        });
      }
      
      delete compania.password_hacienda;
      
      res.json({
        success: true,
        mensaje: 'Configuración actualizada exitosamente',
        data: compania
      });
    } catch (error) {
      console.error('Error al actualizar configuración:', error);
      res.status(500).json({
        success: false,
        mensaje: error.message
      });
    }
  },

  // Probar conexión con Hacienda
  async probarConexionHacienda(req, res) {
    try {
      const { companiaId } = req.params;
      
      const config = await Compania.obtenerConfiguracionHacienda(companiaId);
      
      if (!config || !config.usuario_hacienda) {
        return res.status(400).json({
          success: false,
          mensaje: 'Configuración de Hacienda incompleta'
        });
      }
      
      // Aquí harías la prueba real con la API de Hacienda
      // Por ahora solo verificamos que los datos existan
      
      res.json({
        success: true,
        mensaje: 'Configuración de Hacienda verificada',
        ambiente: config.ambiente_hacienda,
        usuario: config.usuario_hacienda
      });
    } catch (error) {
      console.error('Error al probar conexión:', error);
      res.status(500).json({
        success: false,
        mensaje: error.message
      });
    }
  },

  // Listar todas las compañías
  async listarCompanias(req, res) {
    try {
      const companias = await Compania.obtenerTodas();
      
      // Remover contraseñas
      companias.forEach(c => delete c.password_hacienda);
      
      res.json({
        success: true,
        data: companias
      });
    } catch (error) {
      console.error('Error al listar compañías:', error);
      res.status(500).json({
        success: false,
        mensaje: error.message
      });
    }
  },

  // Obtener estadísticas de la base de datos
  async obtenerEstadisticas(req, res) {
    try {
      const stats = await pool.query(`
        SELECT 
          (SELECT COUNT(*) FROM companias WHERE activo = true) as total_companias,
          (SELECT COUNT(*) FROM usuarios WHERE activo = true) as total_usuarios,
          (SELECT COUNT(*) FROM clientes WHERE activo = true) as total_clientes,
          (SELECT COUNT(*) FROM articulos WHERE activo = true) as total_articulos,
          (SELECT COUNT(*) FROM facturas WHERE activo = true) as total_facturas,
          (SELECT COUNT(*) FROM facturas WHERE estado_hacienda = 'pendiente') as facturas_pendientes
      `);
      
      res.json({
        success: true,
        data: stats.rows[0]
      });
    } catch (error) {
      console.error('Error al obtener estadísticas:', error);
      res.status(500).json({
        success: false,
        mensaje: error.message
      });
    }
  }
};

module.exports = configController;