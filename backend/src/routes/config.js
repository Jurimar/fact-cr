const express = require('express');
const router = express.Router();
const configController = require('../controllers/configController');

router.get('/verificar-bd', configController.verificarBaseDatos);
router.post('/crear-estructura', configController.crearEstructura);
router.get('/estadisticas', configController.obtenerEstadisticas);
router.get('/companias', configController.listarCompanias);
router.post('/companias', configController.crearCompania);
router.get('/companias/:companiaId', configController.obtenerConfiguracion);
router.put('/companias/:companiaId', configController.actualizarConfiguracion);
router.post('/companias/:companiaId/probar-hacienda', configController.probarConexionHacienda);

module.exports = router;
