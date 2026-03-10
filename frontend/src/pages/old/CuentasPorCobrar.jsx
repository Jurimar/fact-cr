import React, { useState, useEffect } from 'react';
import { DollarSign, FileText, Clock, CheckCircle, AlertCircle, Plus, X, Save, Search, Eye } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function CuentasPorCobrar() {
  const [companiaId] = useState(1);
  const [cuentas, setCuentas] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState('todas');
  const [mostrarModalAbono, setMostrarModalAbono] = useState(false);
  const [mostrarModalDetalle, setMostrarModalDetalle] = useState(false);
  const [cuentaSeleccionada, setCuentaSeleccionada] = useState(null);
  const [filtrosBusqueda, setFiltrosBusqueda] = useState({
    cliente_nombre: '',
    cliente_cedula: '',
    fecha_desde: '',
    fecha_hasta: ''
  });
  const [formAbono, setFormAbono] = useState({
    monto: '',
    medio_pago: '01',
    fecha_pago: new Date().toISOString().split('T')[0],
    referencia: '',
    notas: ''
  });

  useEffect(() => {
    cargarCuentas();
    cargarResumen();
  }, [filtro]);

  const cargarCuentas = async () => {
    try {
      setLoading(true);
      let url = `${API_URL}/cuentas-por-cobrar?compania_id=${companiaId}`;
      if (filtro !== 'todas') {
        url += `&estado=${filtro}`;
      }
      
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) {
        let resultado = data.data;
        
        if (filtrosBusqueda.cliente_nombre) {
          resultado = resultado.filter(c => 
            c.cliente_nombre?.toLowerCase().includes(filtrosBusqueda.cliente_nombre.toLowerCase())
          );
        }
        
        if (filtrosBusqueda.cliente_cedula) {
          resultado = resultado.filter(c => 
            c.cliente_cedula?.includes(filtrosBusqueda.cliente_cedula)
          );
        }
        
        setCuentas(resultado);
      }
    } catch (error) {
      console.error('Error al cargar cuentas:', error);
    } finally {
      setLoading(false);
    }
  };

  const cargarResumen = async () => {
    try {
      const response = await fetch(`${API_URL}/cuentas-por-cobrar/resumen?compania_id=${companiaId}`);
      const data = await response.json();
      if (data.success) {
        setResumen(data.data);
      }
    } catch (error) {
      console.error('Error al cargar resumen:', error);
    }
  };

  const abrirModalAbono = (cuenta) => {
    setCuentaSeleccionada(cuenta);
    setFormAbono({
      monto: '',
      medio_pago: '01',
      fecha_pago: new Date().toISOString().split('T')[0],
      referencia: '',
      notas: ''
    });
    setMostrarModalAbono(true);
  };

  const registrarAbono = async () => {
    if (!formAbono.monto || parseFloat(formAbono.monto) <= 0) {
      alert('Debe ingresar un monto válido');
      return;
    }

    if (parseFloat(formAbono.monto) > parseFloat(cuentaSeleccionada.saldo_pendiente)) {
      alert('El monto del abono no puede ser mayor al saldo pendiente');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/cuentas-por-cobrar/${cuentaSeleccionada.id}/abonos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formAbono)
      });

      const data = await response.json();

      if (data.success) {
        alert('✅ Abono registrado exitosamente');
        setMostrarModalAbono(false);
        cargarCuentas();
        cargarResumen();
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al registrar abono: ' + error.message);
    }
  };

  const abrirModalDetalle = async (cuenta) => {
    try {
      const response = await fetch(`${API_URL}/cuentas-por-cobrar/${cuenta.id}`);
      const data = await response.json();
      if (data.success) {
        console.log('Cuenta con abonos:', data.data);
        setCuentaSeleccionada(data.data);
        setMostrarModalDetalle(true);
      }
    } catch (error) {
      console.error('Error al cargar detalle:', error);
      alert('Error al cargar detalle');
    }
  };

  const getEstadoBadge = (estado, diasVencidos) => {
    if (estado === 'pagada') {
      return <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">Pagada</span>;
    }
    if (estado === 'vencida') {
      return <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">Vencida ({diasVencidos}d)</span>;
    }
    return <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">Pendiente</span>;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header y filtros - mismo código */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center gap-3">
            <DollarSign size={32} className="text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Cuentas por Cobrar</h1>
              <p className="text-gray-600">Gestiona tus cuentas de crédito y abonos</p>
            </div>
          </div>
        </div>

        {/* Resumen */}
        {resumen && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-yellow-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Pendientes</p>
                  <p className="text-2xl font-bold text-gray-900">{resumen.total_pendientes || 0}</p>
                </div>
                <Clock className="text-yellow-500" size={32} />
              </div>
              <p className="text-sm text-gray-600 mt-2">
                ₡{parseFloat(resumen.monto_pendiente || 0).toLocaleString('es-CR', {minimumFractionDigits: 2})}
              </p>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-red-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Vencidas</p>
                  <p className="text-2xl font-bold text-gray-900">{resumen.total_vencidas || 0}</p>
                </div>
                <AlertCircle className="text-red-500" size={32} />
              </div>
              <p className="text-sm text-gray-600 mt-2">
                ₡{parseFloat(resumen.monto_vencido || 0).toLocaleString('es-CR', {minimumFractionDigits: 2})}
              </p>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-green-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Pagadas</p>
                  <p className="text-2xl font-bold text-gray-900">{resumen.total_pagadas || 0}</p>
                </div>
                <CheckCircle className="text-green-500" size={32} />
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-blue-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total por Cobrar</p>
                  <p className="text-2xl font-bold text-blue-600">
                    ₡{(parseFloat(resumen.monto_pendiente || 0) + parseFloat(resumen.monto_vencido || 0)).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                  </p>
                </div>
                <DollarSign className="text-blue-500" size={32} />
              </div>
            </div>
          </div>
        )}

        {/* Filtros de estado */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex gap-2">
            {['todas', 'pendiente', 'vencida', 'pagada'].map(estado => (
              <button
                key={estado}
                onClick={() => setFiltro(estado)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filtro === estado
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {estado.charAt(0).toUpperCase() + estado.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Tabla de cuentas */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <p className="text-gray-500">Cargando cuentas...</p>
            </div>
          ) : cuentas.length === 0 ? (
            <div className="p-12 text-center">
              <FileText size={48} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No hay cuentas por cobrar</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Factura</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cliente</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha Emisión</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vencimiento</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monto Original</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Saldo</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Estado</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {cuentas.map(cuenta => (
                    <tr key={cuenta.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <span className="font-mono font-medium text-blue-600">{cuenta.numero_consecutivo}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-gray-900">{cuenta.cliente_nombre}</p>
                          <p className="text-sm text-gray-600">{cuenta.cliente_cedula}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {new Date(cuenta.fecha_factura).toLocaleDateString('es-CR')}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {new Date(cuenta.fecha_vencimiento).toLocaleDateString('es-CR')}
                      </td>
                      <td className="px-6 py-4 text-right font-medium text-gray-900">
                        ₡{parseFloat(cuenta.monto_original).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-bold text-lg text-blue-600">
                          ₡{parseFloat(cuenta.saldo_pendiente).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {getEstadoBadge(cuenta.estado, cuenta.dias_vencidos)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          {cuenta.estado !== 'pagada' && (
                            <button
                              onClick={() => abrirModalAbono(cuenta)}
                              className="flex items-center gap-2 px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
                            >
                              <Plus size={14} />
                              Abono
                            </button>
                          )}
                          <button
                            onClick={() => abrirModalDetalle(cuenta)}
                            className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                          >
                            <Eye size={14} />
                            {cuenta.estado === 'pagada' ? 'Ver Pagos' : 'Detalle'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal de Abono - COMPLETO */}
        {mostrarModalAbono && cuentaSeleccionada && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] flex flex-col">
              <div className="flex-shrink-0 border-b px-4 py-3 flex items-center justify-between">
                <h2 className="text-lg font-bold">Registrar Abono</h2>
                <button onClick={() => setMostrarModalAbono(false)} className="text-gray-500 hover:text-gray-700">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                <div className="bg-blue-50 p-3 rounded-lg mb-4">
                  <p className="text-xs text-gray-600">Cliente</p>
                  <p className="font-bold text-sm text-gray-900">{cuentaSeleccionada.cliente_nombre}</p>
                  <p className="text-xs text-gray-600 mt-1">Factura: {cuentaSeleccionada.numero_consecutivo}</p>
                  <p className="text-base font-bold text-blue-600 mt-1">
                    Saldo: ₡{parseFloat(cuentaSeleccionada.saldo_pendiente).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Monto del Abono *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formAbono.monto}
                      onChange={(e) => setFormAbono({...formAbono, monto: e.target.value})}
                      className="w-full px-3 py-2 text-sm border rounded-lg"
                      placeholder="0.00"
                      max={cuentaSeleccionada.saldo_pendiente}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Fecha de Pago *
                    </label>
                    <input
                      type="date"
                      value={formAbono.fecha_pago}
                      onChange={(e) => setFormAbono({...formAbono, fecha_pago: e.target.value})}
                      className="w-full px-3 py-2 text-sm border rounded-lg"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Medio de Pago *
                    </label>
                    <select
                      value={formAbono.medio_pago}
                      onChange={(e) => setFormAbono({...formAbono, medio_pago: e.target.value})}
                      className="w-full px-3 py-2 text-sm border rounded-lg"
                    >
                      <option value="01">Efectivo</option>
                      <option value="02">Tarjeta</option>
                      <option value="03">Cheque</option>
                      <option value="04">Transferencia</option>
                      <option value="05">SINPE Móvil</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Referencia
                    </label>
                    <input
                      type="text"
                      value={formAbono.referencia}
                      onChange={(e) => setFormAbono({...formAbono, referencia: e.target.value})}
                      className="w-full px-3 py-2 text-sm border rounded-lg"
                      placeholder="Número de cheque, transferencia, etc."
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Notas
                    </label>
                    <textarea
                      value={formAbono.notas}
                      onChange={(e) => setFormAbono({...formAbono, notas: e.target.value})}
                      className="w-full px-3 py-2 text-sm border rounded-lg"
                      rows="2"
                      placeholder="Observaciones adicionales..."
                    />
                  </div>
                </div>
              </div>

              <div className="flex-shrink-0 border-t p-4 flex gap-2">
                <button
                  onClick={registrarAbono}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
                >
                  <Save size={16} />
                  Registrar
                </button>
                <button
                  onClick={() => setMostrarModalAbono(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Detalle */}
        {mostrarModalDetalle && cuentaSeleccionada && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h2 className="text-2xl font-bold">Detalle de Pagos</h2>
                <button onClick={() => setMostrarModalDetalle(false)} className="text-gray-500 hover:text-gray-700">
                  <X size={24} />
                </button>
              </div>

              <div className="p-6">
                <div className="bg-blue-50 p-4 rounded-lg mb-6">
                  <p className="text-sm text-gray-600">Cliente</p>
                  <p className="font-bold text-gray-900">{cuentaSeleccionada.cliente_nombre}</p>
                  <p className="text-sm text-gray-600 mt-2">Factura: {cuentaSeleccionada.numero_consecutivo}</p>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div>
                      <p className="text-sm text-gray-600">Monto Original</p>
                      <p className="font-bold text-gray-900">
                        ₡{parseFloat(cuentaSeleccionada.monto_original).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Saldo Pendiente</p>
                      <p className="font-bold text-blue-600">
                        ₡{parseFloat(cuentaSeleccionada.saldo_pendiente).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                      </p>
                    </div>
                  </div>
                </div>

                <h3 className="text-lg font-bold mb-4">Historial de Abonos</h3>

                {cuentaSeleccionada.abonos && cuentaSeleccionada.abonos.length > 0 ? (
                  <div className="space-y-3">
                    {cuentaSeleccionada.abonos.map((abono) => (
                      <div key={abono.id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-bold text-gray-900">
                              ₡{parseFloat(abono.monto).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                            </p>
                            <p className="text-sm text-gray-600">
                              {new Date(abono.fecha_pago).toLocaleDateString('es-CR')}
                            </p>
                          </div>
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                            {abono.medio_pago === '01' ? 'Efectivo' :
                             abono.medio_pago === '02' ? 'Tarjeta' :
                             abono.medio_pago === '03' ? 'Cheque' :
                             abono.medio_pago === '04' ? 'Transferencia' : 'SINPE'}
                          </span>
                        </div>
                        {abono.referencia && (
                          <p className="text-sm text-gray-600">Ref: {abono.referencia}</p>
                        )}
                        {abono.notas && (
                          <p className="text-sm text-gray-600 mt-1">{abono.notas}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-8">No hay abonos registrados</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}