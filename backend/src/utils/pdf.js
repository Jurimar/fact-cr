const PDFDocument = require('pdfkit');

async function generarPDF(factura) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'LETTER', margin: 50 });
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });

      // Header
      doc.fontSize(20).text('FACTURA ELECTRÓNICA', { align: 'center' });
      doc.moveDown();
      
      // Información de la factura
      doc.fontSize(12);
      doc.text(`Consecutivo: ${factura.numero_consecutivo}`);
      doc.text(`Fecha: ${new Date(factura.fecha_emision).toLocaleDateString('es-CR')}`);
      doc.text(`Clave: ${factura.clave}`);
      doc.moveDown();

      // Cliente
      doc.fontSize(14).text('CLIENTE', { underline: true });
      doc.fontSize(10);
      doc.text(`Nombre: ${factura.cliente_nombre || factura.nombre}`);
      doc.text(`Cédula: ${factura.cliente_cedula || factura.cedula}`);
      if (factura.correo) doc.text(`Correo: ${factura.correo}`);
      if (factura.telefono) doc.text(`Teléfono: ${factura.telefono}`);
      doc.moveDown();

      // Detalle
      doc.fontSize(14).text('DETALLE', { underline: true });
      doc.fontSize(10);
      
      // Tabla de productos
      const tableTop = doc.y + 10;
      const itemCodeX = 50;
      const descriptionX = 150;
      const quantityX = 350;
      const priceX = 420;
      const amountX = 500;

      doc.text('Código', itemCodeX, tableTop);
      doc.text('Descripción', descriptionX, tableTop);
      doc.text('Cant', quantityX, tableTop);
      doc.text('Precio', priceX, tableTop);
      doc.text('Total', amountX, tableTop);
      
      doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

      let currentY = tableTop + 25;
      
      if (factura.detalles && Array.isArray(factura.detalles)) {
        factura.detalles.forEach((detalle) => {
          if (currentY > 700) {
            doc.addPage();
            currentY = 50;
          }

          doc.text(detalle.codigo_articulo, itemCodeX, currentY, { width: 90 });
          doc.text(detalle.descripcion, descriptionX, currentY, { width: 180 });
          doc.text(detalle.cantidad.toString(), quantityX, currentY);
          doc.text(`₡${parseFloat(detalle.precio_unitario).toLocaleString()}`, priceX, currentY);
          doc.text(`₡${parseFloat(detalle.monto_total_linea).toLocaleString()}`, amountX, currentY);
          
          currentY += 30;
        });
      }

      // Totales
      doc.moveTo(350, currentY).lineTo(550, currentY).stroke();
      currentY += 10;
      
      doc.fontSize(12);
      doc.text('Subtotal:', 350, currentY);
      doc.text(`₡${parseFloat(factura.subtotal).toLocaleString('es-CR', {minimumFractionDigits: 2})}`, 450, currentY);
      
      currentY += 20;
      doc.text('IVA (13%):', 350, currentY);
      doc.text(`₡${parseFloat(factura.impuesto).toLocaleString('es-CR', {minimumFractionDigits: 2})}`, 450, currentY);
      
      currentY += 20;
      doc.fontSize(14).text('TOTAL:', 350, currentY);
      doc.text(`₡${parseFloat(factura.total).toLocaleString('es-CR', {minimumFractionDigits: 2})}`, 450, currentY);

      // Footer
      doc.fontSize(8).text(
        'Documento generado electrónicamente - Ministerio de Hacienda Costa Rica',
        50,
        750,
        { align: 'center' }
      );

      doc.end();
      
    } catch (error) {
      reject(error);
    }
  });
}
module.exports = { generarPDF };