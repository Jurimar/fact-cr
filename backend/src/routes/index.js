const express = require('express');
const router = express.Router();

const authRoutes = require('./auth');
const usuariosRoutes = require('./usuarios');
const configRoutes = require('./config');
const clienteRoutes = require('./clientes');
const articuloRoutes = require('./articulos');
const facturaRoutes = require('./facturas');
const cuentasRoutes = require('./cuentasPorCobrar');
const exoneracionesRoutes = require('./exoneraciones');
// Rutas públicas (sin autenticación)
router.use('/auth', authRoutes);

// Rutas protegidas (requieren autenticación)
router.use('/usuarios', usuariosRoutes);
router.use('/config', configRoutes);
router.use('/clientes', clienteRoutes);
router.use('/articulos', articuloRoutes);
router.use('/facturas', facturaRoutes);
router.use('/cuentas-por-cobrar', cuentasRoutes);
//exoneraciones

router.use('/exoneraciones', exoneracionesRoutes);

module.exports = router;