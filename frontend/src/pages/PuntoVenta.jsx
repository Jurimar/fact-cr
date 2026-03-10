import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Trash2, Search, User, CreditCard, DollarSign, Loader, CheckCircle, ExternalLink, Shield } from 'lucide-react';
import { useCompania } from '../context/CompaniaContext';
import BusquedaClienteModal from '../components/BusquedaClienteModal';
import BusquedaArticuloModal from '../components/BusquedaArticuloModal';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function PuntoVenta() {
  const { companiaId } = useCompania();
  const [mostrarModalCliente, setMostrarModalCliente] = useState(false);
  const [mostrarModalArticulo, setMostrarModalArticulo] = useState(false);
  const [cliente, setCliente] = useState(null);
  const [busquedaCliente, setBusquedaCliente] = useState('');
  const [clientes, setClientes] = useState([]);
  const [articulos, setArticulos] = useState([]);
  const [busquedaArticulo, setBusquedaArticulo] = useState('');
  const [articulosDisponibles, setArticulosDisponibles] = useState([]);
  const [carrito, setCarrito] = useState([]);
  const [tipoVenta, setTipoVenta] = useState('01');
  const [medioPago, setMedioPago] = useState('01');
  const [plazoCredito, setPlazoCredito] = useState(30);
  const [procesando, setProcesando] = useState(false);
  const [mostrarExito, setMostrarExito] = useState(false);
  const [exoneracionesCliente, setExoneracionesCliente] = useState([]);

  useEffect(() => {
    cargarArticulos();
  }, []);

  const cargarArticulos = async () => {
    try {
      const response = await fetch(`${API_URL}/articulos?compania_id=${companiaId}`);
      const data = await response.json();
      if (data.success) {
        setArticulosDisponibles(data.data);
      }
    } catch (error) {
      console.error('Error al cargar artículos:', error);
    }
  };

  const buscarClientes = async (termino) => {
    if (!termino || termino.length < 2) {
      setClientes([]);
      return;
    }
    try {
      const response = await fetch(`${API_URL}/clientes/buscar?q=${termino}&compania_id=${companiaId}`);
      const data = await response.json();
      if (data.success) {
        setClientes(data.data);
      }
    } catch (error) {
      console.error('Error al buscar clientes:', error);
    }
  };

  const cargarExoneracionesCliente = async (clienteId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${API_URL}/exoneraciones/cliente/${clienteId}/vigentes`,
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );
      const data = await response.json();
      
      if (data.success) {
        setExoneracionesCliente(data.data);
        
        if (data.data.length > 0) {
          console.log(`✅ Cliente tiene ${data.data.length} exoneración(es) vigente(s)`);
        }
      }
    } catch (error) {
      console.error('Error al cargar exoneraciones:', error);
      setExoneracionesCliente([]);
    }
  };

  const seleccionarCliente = async (cli) => {
    setCliente(cli);
    setBusquedaCliente('');
    setClientes([]);
    
    await cargarExoneracionesCliente(cli.id);
  };

  const obtenerExoneracionArticulo = (articuloId) => {
    for (const exoneracion of exoneracionesCliente) {
      if (exoneracion.articulos_ids && exoneracion.articulos_ids.includes(articuloId)) {
        return {
          tiene_exoneracion: true,
          porcentaje: parseFloat(exoneracion.porcentaje_exoneracion),
          numero_documento: exoneracion.numero_documento,
          nombre_institucion: exoneracion.nombre_institucion,
          tipo_documento: exoneracion.tipo_documento,
          fecha_emision: exoneracion.fecha_emision
        };
      }
    }
    return { tiene_exoneracion: false };
  };

  const buscarArticulos = async (termino) => {
    if (!termino) {
      setArticulos([]);
      return;
    }
    const resultados = articulosDisponibles.filter(art => 
      art.descripcion.toLowerCase().includes(termino.toLowerCase()) ||
      art.codigo.toLowerCase().includes(termino.toLowerCase())
    );
    setArticulos(resultados);
  };

  const agregarAlCarrito = (articulo) => {
    const exoneracion = obtenerExoneracionArticulo(articulo.id);
    
    if (articulo.tipo_precio === 'variable') {
      const nuevoItem = {
        ...articulo,
        precio_unitario: 0,
        cantidad: 1,
        exoneracion: exoneracion,
        tempId: Date.now()
      };
      setCarrito([...carrito, nuevoItem]);
    } else {
      const existente = carrito.find(item => item.id === articulo.id && !item.tempId);
      if (existente) {
        setCarrito(carrito.map(item => 
          item.id === articulo.id && !item.tempId
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        ));
      } else {
        setCarrito([...carrito, { 
          ...articulo, 
          cantidad: 1,
          exoneracion: exoneracion
        }]);
      }
    }
    
    setBusquedaArticulo('');
    setArticulos([]);
  };

  const actualizarCantidad = (id, cantidad, index) => {
    if (cantidad <= 0) {
      eliminarDelCarrito(id, index);
      return;
    }
    setCarrito(carrito.map((item, i) => 
      i === index ? { ...item, cantidad } : item
    ));
  };

  const eliminarDelCarrito = (id, index) => {
    setCarrito(carrito.filter((item, i) => i !== index));
  };

  const calcularTotales = () => {
    const subtotal = carrito.reduce((sum, item) => {
      const monto = item.precio_unitario * item.cantidad;
      return sum + monto;
    }, 0);

    let impuesto = 0;
    let totalExoneracion = 0;

    carrito.forEach(item => {
      const monto = item.precio_unitario * item.cantidad;
      
      if (item.aplica_impuesto) {
        const exoneracion = item.exoneracion || obtenerExoneracionArticulo(item.id);
        
        if (exoneracion.tiene_exoneracion) {
          const impuestoTotal = monto * (item.tarifa_impuesto / 100);
          const montoExonerado = impuestoTotal * (exoneracion.porcentaje / 100);
          const impuestoAfectado = impuestoTotal - montoExonerado;
          
          impuesto += impuestoAfectado;
          totalExoneracion += montoExonerado;
        } else {
          impuesto += (monto * (item.tarifa_impuesto / 100));
        }
      }
    });

    const total = subtotal + impuesto;

    return { subtotal, impuesto, total, totalExoneracion };
  };

  const generarFactura = async () => {
    if (!cliente) {
      alert('Debe seleccionar un cliente');
      return;
    }

    if (carrito.length === 0) {
      alert('Debe agregar al menos un artículo');
      return;
    }

    const totales = calcularTotales();

    const detalles = carrito.map((item, index) => {
      const montoLinea = item.precio_unitario * item.cantidad;
      let impuestoLinea = 0;
      let montoExoneracion = 0;
      let exoneracionData = null;
      
      if (item.aplica_impuesto) {
        const impuestoTotal = montoLinea * (item.tarifa_impuesto / 100);
        const exoneracion = item.exoneracion || obtenerExoneracionArticulo(item.id);
        
        if (exoneracion.tiene_exoneracion) {
          montoExoneracion = impuestoTotal * (exoneracion.porcentaje / 100);
          impuestoLinea = impuestoTotal - montoExoneracion;
          
          exoneracionData = {
            tipo_documento: exoneracion.tipo_documento,
            numero_documento: exoneracion.numero_documento,
            nombre_institucion: exoneracion.nombre_institucion,
            fecha_emision: exoneracion.fecha_emision,
            porcentaje_compra: exoneracion.porcentaje,
            monto_impuesto: montoExoneracion
          };
        } else {
          impuestoLinea = impuestoTotal;
        }
      }

      return {
        numero_linea: index + 1,
        articulo_id: item.id,
        codigo_articulo: item.codigo,
        descripcion: item.descripcion,
        codigo_cabys: item.codigo_cabys,
        cantidad: item.cantidad,
        unidad_medida: item.unidad_medida,
        precio_unitario: item.precio_unitario,
        monto_total: montoLinea,
        subtotal: montoLinea,
        descuento: 0,
        base_imponible: montoLinea,
        tarifa_impuesto: item.aplica_impuesto ? item.tarifa_impuesto : 0,
        monto_impuesto: impuestoLinea,
        monto_total_linea: montoLinea + impuestoLinea,
        exoneracion: exoneracionData
      };
    });

    const factura = {
      compania_id: companiaId,
      tipo_documento: cliente.tipo_documento_preferido || '01',
      cliente_id: cliente.id,
      fecha_emision: new Date().toISOString(),
      tipo_venta: tipoVenta,
      condicion_venta: tipoVenta,
      plazo_credito: tipoVenta === '02' ? plazoCredito : null,
      medio_pago: medioPago,
      subtotal: totales.subtotal,
      descuento: 0,
      impuesto: totales.impuesto,
      exoneracion: totales.totalExoneracion,
      total: totales.total
    };

    try {
      setProcesando(true);
      const response = await fetch(`${API_URL}/facturas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ factura, detalles })
      });

      const data = await response.json();

      if (data.success) {
        setMostrarExito(true);
        setTimeout(() => {
          limpiarVenta();
          setMostrarExito(false);
        }, 3000);
      } else {
        alert('Error al generar factura: ' + data.mensaje);
      }
    } catch (error) {
      alert('Error al generar factura: ' + error.message);
    } finally {
      setProcesando(false);
    }
  };

  const limpiarVenta = () => {
    setCliente(null);
    setCarrito([]);
    setTipoVenta('01');
    setMedioPago('01');
    setPlazoCredito(30);
    setExoneracionesCliente([]);
  };

  const totales = calcularTotales();

  if (mostrarExito) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-12 text-center">
          <CheckCircle className="mx-auto mb-4 text-green-600" size={80} />
          <h2 className="text-3xl font-bold text-gray-900 mb-2">¡Factura Generada!</h2>
          <p className="text-gray-600">La factura se ha creado exitosamente</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center gap-3">
            <ShoppingCart size={32} className="text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Punto de Venta</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Panel Principal */}
          <div className="lg:col-span-2 space-y-6">
            {/* Selección de Cliente */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center gap-3 mb-4">
                <User size={24} className="text-blue-600" />
                <h2 className="text-xl font-bold">Cliente</h2>
              </div>

              {cliente ? (
                <>
                  <div className="flex items-center justify-between bg-blue-50 p-4 rounded-lg">
                    <div>
                      <p className="font-bold text-gray-900">{cliente.nombre}</p>
                      <p className="text-sm text-gray-600">{cliente.cedula}</p>
                    </div>
                    <button
                      onClick={() => {
                        setCliente(null);
                        setExoneracionesCliente([]);
                      }}
                      className="text-red-600 hover:text-red-700"
                    >
                      Cambiar
                    </button>
                  </div>
                  
                  {/* Banner de exoneraciones */}
                  {exoneracionesCliente.length > 0 && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-4">
                      <div className="flex items-start gap-3">
                        <Shield className="text-green-600 flex-shrink-0 mt-0.5" size={20} />
                        <div>
                          <p className="font-medium text-green-900">
                            Cliente con {exoneracionesCliente.length} exoneración(es) vigente(s)
                          </p>
                          {exoneracionesCliente.map((exo, idx) => (
                            <p key={idx} className="text-sm text-green-700 mt-1">
                              • {exo.porcentaje_exoneracion}% - {exo.nombre_institucion} 
                              (Doc: {exo.numero_documento})
                            </p>
                          ))}
                          <p className="text-xs text-green-600 mt-2">
                            La exoneración se aplicará automáticamente a los artículos correspondientes
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Buscar cliente por nombre o cédula..."
                      value={busquedaCliente}
                      onChange={(e) => {
                        setBusquedaCliente(e.target.value);
                        buscarClientes(e.target.value);
                      }}
                      className="w-full px-4 py-3 border rounded-lg"
                    />
                    {clientes.length > 0 && (
                      <div className="absolute w-full bg-white border rounded-lg mt-1 shadow-lg z-10 max-h-60 overflow-y-auto">
                        {clientes.map(cli => (
                          <button
                            key={cli.id}
                            onClick={() => seleccionarCliente(cli)}
                            className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b"
                          >
                            <p className="font-medium">{cli.nombre}</p>
                            <p className="text-sm text-gray-600">{cli.cedula}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => setMostrarModalCliente(true)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 border-2 border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50"
                  >
                    <ExternalLink size={16} />
                    Búsqueda Avanzada
                  </button>
                </div>
              )}
            </div>

            {/* Búsqueda de Artículos */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center gap-3 mb-4">
                <Search size={24} className="text-blue-600" />
                <h2 className="text-xl font-bold">Agregar Artículos</h2>
              </div>

              <div className="space-y-3">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Buscar artículo..."
                    value={busquedaArticulo}
                    onChange={(e) => {
                      setBusquedaArticulo(e.target.value);
                      buscarArticulos(e.target.value);
                    }}
                    className="w-full px-4 py-3 border rounded-lg"
                  />
                  {articulos.length > 0 && (
                    <div className="absolute w-full bg-white border rounded-lg mt-1 shadow-lg z-10 max-h-60 overflow-y-auto">
                      {articulos.map(art => (
                        <button
                          key={art.id}
                          onClick={() => agregarAlCarrito(art)}
                          className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b"
                        >
                          <div className="flex justify-between">
                            <div>
                              <p className="font-medium">{art.descripcion}</p>
                              <p className="text-sm text-gray-600">{art.codigo}</p>
                            </div>
                            <p className="font-bold text-blue-600">
                              ₡{art.precio_unitario.toLocaleString()}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setMostrarModalArticulo(true)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 border-2 border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50"
                >
                  <ExternalLink size={16} />
                  Búsqueda Avanzada
                </button>
              </div>
            </div>

            {/* Carrito */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold mb-4">Artículos</h2>

              {carrito.length === 0 ? (
                <p className="text-center text-gray-500 py-8">No hay artículos en el carrito</p>
              ) : (
                <div className="space-y-3">
                  {carrito.map((item, index) => {
                    const subtotalItem = item.precio_unitario * item.cantidad;
                    let impuestoItem = 0;
                    let exoneracionItem = 0;
                    
                    if (item.aplica_impuesto) {
                      const impuestoTotal = subtotalItem * (item.tarifa_impuesto / 100);
                      
                      if (item.exoneracion && item.exoneracion.tiene_exoneracion) {
                        exoneracionItem = impuestoTotal * (item.exoneracion.porcentaje / 100);
                        impuestoItem = impuestoTotal - exoneracionItem;
                      } else {
                        impuestoItem = impuestoTotal;
                      }
                    }
                    
                    const totalItem = subtotalItem + impuestoItem;

                    return (
                      <div key={item.tempId || item.id + '-' + index} className="border-b pb-3">
                        <div className="flex items-center gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{item.descripcion}</p>
                              {item.exoneracion && item.exoneracion.tiene_exoneracion && (
                                <span 
                                  className="px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded-full flex items-center gap-1"
                                  title={`Exonerado ${item.exoneracion.porcentaje}% - ${item.exoneracion.nombre_institucion}`}
                                >
                                  🛡️ {item.exoneracion.porcentaje}%
                                </span>
                              )}
                            </div>
                            
                            <div className="flex items-center gap-2 mt-1">
                              {item.tipo_precio === 'variable' ? (
                                <div className="flex items-center gap-2">
                                  <span className="text-sm text-gray-600">₡</span>
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={item.precio_unitario}
                                    onChange={(e) => {
                                      const nuevoPrecio = parseFloat(e.target.value) || 0;
                                      setCarrito(carrito.map((c, i) => 
                                        i === index ? { ...c, precio_unitario: nuevoPrecio } : c
                                      ));
                                    }}
                                    className="w-24 px-2 py-1 border rounded text-sm"
                                    placeholder="0.00"
                                  />
                                  <span className="text-sm text-gray-600">× {item.cantidad}</span>
                                  <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded">Variable</span>
                                </div>
                              ) : (
                                <p className="text-sm text-gray-600">
                                  ₡{item.precio_unitario.toLocaleString()} × {item.cantidad}
                                </p>
                              )}
                            </div>
                            
                            {item.exoneracion && item.exoneracion.tiene_exoneracion && item.aplica_impuesto && (
                              <div className="mt-1 text-xs text-gray-600">
                                <span>IVA: ₡{impuestoItem.toLocaleString()} </span>
                                <span className="text-green-600">
                                  (ahorro: ₡{exoneracionItem.toLocaleString()})
                                </span>
                              </div>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => actualizarCantidad(item.tempId || item.id, item.cantidad - 1, index)}
                              className="w-8 h-8 bg-gray-200 rounded hover:bg-gray-300"
                            >
                              -
                            </button>
                            <span className="w-12 text-center font-bold">{item.cantidad}</span>
                            <button
                              onClick={() => actualizarCantidad(item.tempId || item.id, item.cantidad + 1, index)}
                              className="w-8 h-8 bg-gray-200 rounded hover:bg-gray-300"
                            >
                              +
                            </button>
                          </div>
                          
                          <div className="text-right">
                            <p className="font-bold">₡{totalItem.toLocaleString()}</p>
                          </div>
                          
                          <button
                            onClick={() => eliminarDelCarrito(item.tempId || item.id, index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 size={20} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Panel Lateral - Resumen y Pago */}
          <div className="space-y-6">
            {/* Totales */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold mb-4">Resumen</h2>
              
              <div className="space-y-3 mb-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium">₡{totales.subtotal.toLocaleString('es-CR', {minimumFractionDigits: 2})}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">IVA (13%):</span>
                  <span className="font-medium">₡{totales.impuesto.toLocaleString('es-CR', {minimumFractionDigits: 2})}</span>
                </div>
                {totales.totalExoneracion > 0 && (
                  <>
                    <div className="flex justify-between text-green-600">
                      <span>Exoneración:</span>
                      <span className="font-medium">
                        -₡{totales.totalExoneracion.toLocaleString('es-CR', {minimumFractionDigits: 2})}
                      </span>
                    </div>
                    <div className="text-xs text-gray-600 mb-2">
                      {exoneracionesCliente.length} exoneración(es) aplicada(s)
                    </div>
                  </>
                )}
                <div className="flex justify-between text-xl font-bold border-t pt-3">
                  <span>Total:</span>
                  <span className="text-blue-600">₡{totales.total.toLocaleString('es-CR', {minimumFractionDigits: 2})}</span>
                </div>
              </div>
            </div>

            {/* Opciones de Pago */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold mb-4">Forma de Pago</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Tipo de Venta</label>
                  <select
                    value={tipoVenta}
                    onChange={(e) => setTipoVenta(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg"
                  >
                    <option value="01">Contado</option>
                    <option value="02">Crédito</option>
                  </select>
                </div>

                {tipoVenta === '02' && (
                  <div>
                    <label className="block text-sm font-medium mb-2">Plazo (días)</label>
                    <input
                      type="number"
                      value={plazoCredito}
                      onChange={(e) => setPlazoCredito(parseInt(e.target.value))}
                      className="w-full px-4 py-2 border rounded-lg"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium mb-2">Medio de Pago</label>
                  <select
                    value={medioPago}
                    onChange={(e) => setMedioPago(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg"
                  >
                    <option value="01">Efectivo</option>
                    <option value="02">Tarjeta</option>
                    <option value="03">Cheque</option>
                    <option value="04">Transferencia</option>
                  </select>
                </div>

                <button
                  onClick={generarFactura}
                  disabled={procesando || !cliente || carrito.length === 0}
                  className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-lg"
                >
                  {procesando ? (
                    <>
                      <Loader className="animate-spin" size={24} />
                      Procesando...
                    </>
                  ) : (
                    <>
                      <CheckCircle size={24} />
                      Generar Factura
                    </>
                  )}
                </button>

                <button
                  onClick={limpiarVenta}
                  className="w-full px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Limpiar
                </button>
              </div>
            </div>
          </div>
        </div>

       

        <BusquedaClienteModal
          isOpen={mostrarModalCliente}
          onClose={() => setMostrarModalCliente(false)}
          onSelect={seleccionarCliente}
          companiaId={companiaId}
        />

        <BusquedaArticuloModal
          isOpen={mostrarModalArticulo}
          onClose={() => setMostrarModalArticulo(false)}
          onSelect={agregarAlCarrito}
          companiaId={companiaId}
        />
      </div>
    </div>
  );
}