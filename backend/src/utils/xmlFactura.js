const { create } = require('xmlbuilder2');

function construirXML(factura, detalles, compania) {
  try {
    const fecha = new Date(factura.fecha_emision);
    const fechaISO = fecha.toISOString();

    const root = create({ version: '1.0', encoding: 'UTF-8' })
      .ele('FacturaElectronica', {
        'xmlns': 'https://cdn.comprobanteselectronicos.go.cr/xml-schemas/v4.3/facturaElectronica',
        'xmlns:ds': 'http://www.w3.org/2000/09/xmldsig#',
        'xmlns:xsd': 'http://www.w3.org/2001/XMLSchema',
        'xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance'
      });

    // Clave
    root.ele('Clave').txt(factura.clave);

    // Código de Actividad
    root.ele('CodigoActividad').txt(compania.codigo_actividad || '722001');

    // Número Consecutivo
    root.ele('NumeroConsecutivo').txt(factura.numero_consecutivo);

    // Fecha de Emisión
    root.ele('FechaEmision').txt(fechaISO);

    // Emisor
    const emisor = root.ele('Emisor');
    emisor.ele('Nombre').txt(compania.nombre);
    
    const idEmisor = emisor.ele('Identificacion');
    idEmisor.ele('Tipo').txt(compania.tipo_identificacion || '02');
    idEmisor.ele('Numero').txt(compania.cedula);

    if (compania.nombre_comercial) {
      emisor.ele('NombreComercial').txt(compania.nombre_comercial);
    }

    const ubicacionEmisor = emisor.ele('Ubicacion');
    ubicacionEmisor.ele('Provincia').txt(compania.provincia || '1');
    ubicacionEmisor.ele('Canton').txt(compania.canton || '01');
    ubicacionEmisor.ele('Distrito').txt(compania.distrito || '01');
    ubicacionEmisor.ele('OtrasSenas').txt(compania.direccion || 'San Jose, Costa Rica');

    const telefonoEmisor = emisor.ele('Telefono');
    telefonoEmisor.ele('CodigoPais').txt('506');
    telefonoEmisor.ele('NumTelefono').txt(compania.telefono || '00000000');

    emisor.ele('CorreoElectronico').txt(compania.correo);

    // Receptor
    const receptor = root.ele('Receptor');
    receptor.ele('Nombre').txt(factura.cliente_nombre || factura.nombre);

    const idReceptor = receptor.ele('Identificacion');
    idReceptor.ele('Tipo').txt(factura.tipo_identificacion_cliente || '01');
    idReceptor.ele('Numero').txt(factura.cliente_cedula || factura.cedula);

    if (factura.correo) {
      receptor.ele('CorreoElectronico').txt(factura.correo);
    }

    // Condición de Venta
    root.ele('CondicionVenta').txt(factura.condicion_venta || '01');

    // Plazo de Crédito
    root.ele('PlazoCredito').txt(factura.plazo_credito || '0');

    // Medio de Pago
    root.ele('MedioPago').txt(factura.medio_pago || '01');

    // Detalles de la Factura
    const detalleServicio = root.ele('DetalleServicio');

    detalles.forEach((detalle, index) => {
      const lineaDetalle = detalleServicio.ele('LineaDetalle');
      lineaDetalle.ele('NumeroLinea').txt(String(index + 1));

      const codigo = lineaDetalle.ele('Codigo');
      codigo.ele('Tipo').txt('04');
      codigo.ele('Codigo').txt(detalle.codigo_articulo);

      lineaDetalle.ele('Cantidad').txt(String(detalle.cantidad));
      lineaDetalle.ele('UnidadMedida').txt('Sp');
      lineaDetalle.ele('Detalle').txt(detalle.descripcion);
      lineaDetalle.ele('PrecioUnitario').txt(String(parseFloat(detalle.precio_unitario).toFixed(5)));
      lineaDetalle.ele('MontoTotal').txt(String(parseFloat(detalle.subtotal).toFixed(5)));
      lineaDetalle.ele('SubTotal').txt(String(parseFloat(detalle.subtotal).toFixed(5)));

      // Impuesto (IVA 13%)
      const impuesto = lineaDetalle.ele('Impuesto');
      impuesto.ele('Codigo').txt('01');
      impuesto.ele('CodigoTarifa').txt('08');
      impuesto.ele('Tarifa').txt('13');
      impuesto.ele('Monto').txt(String(parseFloat(detalle.monto_impuesto).toFixed(5)));

      lineaDetalle.ele('MontoTotalLinea').txt(String(parseFloat(detalle.monto_total_linea).toFixed(5)));
    });

    // Resumen de la Factura
    const resumenFactura = root.ele('ResumenFactura');
    
    const codigoTipoMoneda = resumenFactura.ele('CodigoTipoMoneda');
    codigoTipoMoneda.ele('CodigoMoneda').txt('CRC');
    codigoTipoMoneda.ele('TipoCambio').txt('1.00000');

    resumenFactura.ele('TotalServGravados').txt(String(parseFloat(factura.subtotal).toFixed(5)));
    resumenFactura.ele('TotalServExentos').txt('0.00000');
    resumenFactura.ele('TotalMercanciasGravadas').txt('0.00000');
    resumenFactura.ele('TotalMercanciasExentas').txt('0.00000');
    resumenFactura.ele('TotalGravado').txt(String(parseFloat(factura.subtotal).toFixed(5)));
    resumenFactura.ele('TotalExento').txt('0.00000');
    resumenFactura.ele('TotalVenta').txt(String(parseFloat(factura.subtotal).toFixed(5)));
    resumenFactura.ele('TotalDescuentos').txt('0.00000');
    resumenFactura.ele('TotalVentaNeta').txt(String(parseFloat(factura.subtotal).toFixed(5)));
    resumenFactura.ele('TotalImpuesto').txt(String(parseFloat(factura.impuesto).toFixed(5)));
    resumenFactura.ele('TotalComprobante').txt(String(parseFloat(factura.total).toFixed(5)));

    return root.end({ prettyPrint: true });
    
  } catch (error) {
    console.error('Error al construir XML:', error);
    throw error;
  }
}

module.exports = { construirXML };