const express = require('express');
const router = express.Router();
const cuentasPorCobrarController = require('../controllers/cuentasPorCobrarController');

router.get('/', cuentasPorCobrarController.obtenerTodas);
router.get('/resumen', cuentasPorCobrarController.obtenerResumen);
router.get('/:id', cuentasPorCobrarController.obtenerPorId);
router.post('/:id/abonos', cuentasPorCobrarController.registrarAbono);

module.exports = router;
