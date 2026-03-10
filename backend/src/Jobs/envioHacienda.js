const cron = require('node-cron');
const haciendaService = require('../services/haciendaService');
const db = require('../config/database');

async function procesarFacturasPendientes() {
  console.log('🚀 Iniciando proceso de envío automático a Hacienda...');
  console.log(`⏰ Fecha: ${new Date().toISOString()}`);
  
  try {
    // Obtener facturas pendientes
    const query = `
      SELECT id, numero_consecutivo, clave, total
      FROM facturas
      WHERE estado_hacienda = 'pendiente'
      AND activo = true
      AND anulada = false
      ORDER BY fecha_emision ASC
    `;
    
    const result = await db.query(query);
    const facturasPendientes = result.rows;
    
    if (facturasPendientes.length === 0) {
      console.log('✅ No hay facturas pendientes de envío');
      return {
        total: 0,
        exitosas: 0,
        fallidas: 0
      };
    }
    
    console.log(`📝 Facturas pendientes encontradas: ${facturasPendientes.length}`);
    
    let exitosas = 0;
    let fallidas = 0;
    
    // Procesar cada factura
    for (const factura of facturasPendientes) {
      console.log(`\n📤 Procesando factura ${factura.numero_consecutivo}...`);
      
      try {
        const resultado = await haciendaService.enviarFactura(factura.id);
        
        if (resultado.success) {
          exitosas++;
          console.log(`✅ Factura ${factura.numero_consecutivo} enviada exitosamente`);
        } else {
          fallidas++;
          console.log(`❌ Error en factura ${factura.numero_consecutivo}: ${resultado.mensaje}`);
        }
      } catch (error) {
        fallidas++;
        console.error(`❌ Error al procesar factura ${factura.numero_consecutivo}:`, error.message);
      }
      
      // Pausa de 2 segundos entre facturas
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    console.log('\n' + '='.repeat(50));
    console.log('📊 RESUMEN DEL PROCESO:');
    console.log(`   Total procesadas: ${facturasPendientes.length}`);
    console.log(`   ✅ Exitosas: ${exitosas}`);
    console.log(`   ❌ Fallidas: ${fallidas}`);
    console.log('='.repeat(50) + '\n');
    
    // Registrar en log de sistema
    await registrarLog({
      tipo: 'envio_automatico',
      total: facturasPendientes.length,
      exitosas,
      fallidas,
      fecha: new Date()
    });
    
    return {
      total: facturasPendientes.length,
      exitosas,
      fallidas
    };
    
  } catch (error) {
    console.error('💥 Error crítico en el proceso de envío:', error);
    throw error;
  }
}

async function registrarLog(datos) {
  try {
    const query = `
      INSERT INTO logs_sistema (tipo, datos, fecha)
      VALUES ($1, $2, $3)
    `;
    
    await db.query(query, [
      datos.tipo,
      JSON.stringify(datos),
      datos.fecha
    ]);
  } catch (error) {
    console.error('Error al registrar log:', error);
  }
}

// Configurar cron job
function iniciarCronJob() {
  // Por defecto: todos los días a las 6:00 AM
  const cronExpression = process.env.CRON_ENVIO_HACIENDA || '0 6 * * *';
  
  console.log(`⏰ Configurando envío automático con cron: ${cronExpression}`);
  
  cron.schedule(cronExpression, async () => {
    console.log('\n🔔 Ejecutando envío automático programado...');
    await procesarFacturasPendientes();
  }, {
    timezone: 'America/Costa_Rica'
  });
  
  console.log('✅ Cron job configurado exitosamente');
}

// Ejecutar manualmente
async function ejecutarManual() {
  console.log('🔧 Ejecutando proceso manual de envío...');
  return await procesarFacturasPendientes();
}

module.exports = {
  iniciarCronJob,
  ejecutarManual,
  procesarFacturasPendientes
};