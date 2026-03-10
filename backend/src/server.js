const express = require('express');
const cors = require('cors');
require('dotenv').config();

const routes = require('./routes');
const { iniciarCronJob } = require('./jobs/envioHacienda');
const { runMigrations } = require('./config/migrate');

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas
app.use('/api', routes);

// Ruta de health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Manejo de errores
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    mensaje: 'Error interno del servidor',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Iniciar servidor
async function startServer() {
  try {
    // Ejecutar migraciones
    console.log('🔄 Verificando base de datos...');
    await runMigrations();
    
    app.listen(PORT, () => {
      console.log('='.repeat(50));
      console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
      console.log(`📅 Ambiente: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🏢 Hacienda: ${process.env.HACIENDA_AMBIENTE}`);
      console.log('='.repeat(50));
      
      // Iniciar cron job para envío automático
      iniciarCronJob();
    });
  } catch (error) {
    console.error('❌ Error al iniciar servidor:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;