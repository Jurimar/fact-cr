const express = require('express');
const router = express.Router();
const facturaController = require('../controllers/facturaController');

router.get('/', facturaController.obtenerTodas);
router.get('/:id', facturaController.obtenerPorId);
router.get('/:id/xml', facturaController.descargarXML);
router.get('/:id/pdf', facturaController.descargarPDF);
router.post('/', facturaController.crear);

module.exports = router;