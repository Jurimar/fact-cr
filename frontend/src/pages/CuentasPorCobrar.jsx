import React, { useState, useEffect } from 'react';
import { DollarSign, FileText, Clock, CheckCircle, AlertCircle, Plus, X, Save, Search, Eye, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { useCompania } from '../context/CompaniaContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function CuentasPorCobrar() {
  const { companiaId } = useCompania();
  const [cuentas, setCuentas] = useState([]);
  const [cuentasFiltradas, setCuentasFiltradas] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState('todas');
  const [mostrarModalAbono, setMostrarModalAbono] = useState(false);
  const [mostrarModalDetalle, setMostrarModalDetalle] = useState(false);
  const [cuentaSeleccionada, setCuentaSeleccionada] = useState(null);
  const [ordenamiento, setOrdenamiento] = useState({ campo: 'fecha_factura', direccion: 'desc' });
  const [filtrosBusqueda, setFiltrosBusqueda] = useState({
    cliente_nombre: '',
    cliente_cedula: ''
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
  }, [filtro, companiaId]);

  useEffect(() => {
    aplicarFiltrosYOrdenamiento();
  }, [cuentas, filtrosBusqueda, ordenamiento]);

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
        setCuentas(data.data);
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

  const aplicarFiltrosYOrdenamiento = () => {
    let resultado = [...cuentas];

    // Aplicar filtros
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

    // Aplicar ordenamiento
    resultado.sort((a, b) => {
      let valorA, valorB;

      switch (ordenamiento.campo) {
        case 'fecha_factura':
          valorA = new Date(a.fecha_factura);
          valorB = new Date(b.fecha_factura);
          break;
        case 'fecha_vencimiento':
          valorA = new Date(a.fecha_vencimiento);
          valorB = new Date(b.fecha_vencimiento);
          break;
        case 'fecha_ultimo_pago':
          valorA = a.fecha_ultimo_pago ? new Date(a.fecha_ultimo_pago) : new Date(0);
          valorB = b.fecha_ultimo_pago ? new Date(b.fecha_ultimo_pago) : new Date(0);
          break;
        case 'cliente_nombre':
          valorA = a.cliente_nombre?.toLowerCase() || '';
          valorB = b.cliente_nombre?.toLowerCase() || '';
          break;
        case 'monto_original':
          valorA = parseFloat(a.monto_original);
          valorB = parseFloat(b.monto_original);
          break;
        case 'saldo_pendiente':
          valorA = parseFloat(a.saldo_pendiente);
          valorB = parseFloat(b.saldo_pendiente);
          break;
        default:
          return 0;
      }

      if (valorA < valorB) return ordenamiento.direccion === 'asc' ? -1 : 1;
      if (valorA > valorB) return ordenamiento.direccion === 'asc' ? 1 : -1;
      return 0;
    });

    setCuentasFiltradas(resultado);
  };

  const cambiarOrdenamiento = (campo) => {
    setOrdenamiento(prev => ({
      campo,
      direccion: prev.campo === campo && prev.direccion === 'asc' ? 'desc' : 'asc'
    }));
  };

  const IconoOrdenamiento = ({ campo }) => {
    if (ordenamiento.campo !== campo) {
      return <ArrowUpDown size={14} className="text-gray-400" />;
    }
    return ordenamiento.direccion === 'asc' 
      ? <ArrowUp size={14} className="text-blue-600" />
      : <ArrowDown size={14} className="text-blue-600" />;
  };

  const limpiarFiltros = () => {
    setFiltrosBusqueda({
      cliente_nombre: '',
      cliente_cedula: ''
    });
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
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/cuentas-por-cobrar/${cuentaSeleccionada.id}/abonos`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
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
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/cuentas-por-cobrar/${cuenta.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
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
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-4">
          <div className="flex items-center gap-3">
            <DollarSign size={28} className="text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Cuentas por Cobrar</h1>
              <p className="text-sm text-gray-600">Gestiona tus cuentas de crédito y abonos</p>
            </div>
          </div>
        </div>

        {/* Resumen */}
        {resumen && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
            <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-yellow-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-600 mb-1">Pendientes</p>
                  <p className="text-xl font-bold text-gray-900">{resumen.total_pendientes || 0}</p>
                </div>
                <Clock className="text-yellow-500" size={28} />
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-red-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-600 mb-1">Vencidas</p>
                  <p className="text-xl font-bold text-gray-900">{resumen.total_vencidas || 0}</p>
                </div>
                <AlertCircle className="text-red-500" size={28} />
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-green-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-600 mb-1">Pagadas</p>
                  <p className="text-xl font-bold text-gray-900">{resumen.total_pagadas || 0}</p>
                </div>
                <CheckCircle className="text-green-500" size={28} />
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-blue-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-600 mb-1">Total por Cobrar</p>
                  <p className="text-lg font-bold text-blue-600">
                    ₡{(parseFloat(resumen.monto_pendiente || 0) + parseFloat(resumen.monto_vencido || 0)).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                  </p>
                </div>
                <DollarSign className="text-blue-500" size={28} />
              </div>
            </div>
          </div>
        )}

        {/* Filtros de estado */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-4">
          <div className="flex gap-2 mb-3">
            {['todas', 'pendiente', 'vencida', 'pagada'].map(estado => (
              <button
                key={estado}
                onClick={() => setFiltro(estado)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filtro === estado
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {estado.charAt(0).toUpperCase() + estado.slice(1)}
              </button>
            ))}
          </div>

          {/* Filtros de búsqueda */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                <Search size={14} className="inline mr-1" />
                Buscar por Cliente
              </label>
              <input
                type="text"
                placeholder="Nombre del cliente..."
                value={filtrosBusqueda.cliente_nombre}
                onChange={(e) => setFiltrosBusqueda({...filtrosBusqueda, cliente_nombre: e.target.value})}
                className="w-full px-3 py-1.5 text-sm border rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                <Search size={14} className="inline mr-1" />
                Buscar por Cédula
              </label>
              <input
                type="text"
                placeholder="Cédula..."
                value={filtrosBusqueda.cliente_cedula}
                onChange={(e) => setFiltrosBusqueda({...filtrosBusqueda, cliente_cedula: e.target.value})}
                className="w-full px-3 py-1.5 text-sm border rounded-lg"
              />
            </div>

            <div className="flex items-end">
              <button
                onClick={limpiarFiltros}
                className="w-full px-3 py-1.5 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Limpiar Filtros
              </button>
            </div>
          </div>
        </div>

        {/* Tabla de cuentas */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <p className="text-gray-500">Cargando cuentas...</p>
            </div>
          ) : cuentasFiltradas.length === 0 ? (
            <div className="p-12 text-center">
              <FileText size={48} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No hay cuentas por cobrar</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Factura</th>
                    <th 
                      className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100"
                      onClick={() => cambiarOrdenamiento('cliente_nombre')}
                    >
                      <div className="flex items-center gap-1">
                        Cliente
                        <IconoOrdenamiento campo="cliente_nombre" />
                      </div>
                    </th>
                    <th 
                      className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100"
                      onClick={() => cambiarOrdenamiento('fecha_factura')}
                    >
                      <div className="flex items-center gap-1">
                        Emisión
                        <IconoOrdenamiento campo="fecha_factura" />
                      </div>
                    </th>
                    <th 
                      className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100"
                      onClick={() => cambiarOrdenamiento('fecha_vencimiento')}
                    >
                      <div className="flex items-center gap-1">
                        Vence
                        <IconoOrdenamiento campo="fecha_vencimiento" />
                      </div>
                    </th>
                    <th 
                      className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100"
                      onClick={() => cambiarOrdenamiento('fecha_ultimo_pago')}
                    >
                      <div className="flex items-center gap-1">
                        Últ. Pago
                        <IconoOrdenamiento campo="fecha_ultimo_pago" />
                      </div>
                    </th>
                    <th 
                      className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100"
                      onClick={() => cambiarOrdenamiento('monto_original')}
                    >
                      <div className="flex items-center justify-end gap-1">
                        Original
                        <IconoOrdenamiento campo="monto_original" />
                      </div>
                    </th>
                    <th 
                      className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100"
                      onClick={() => cambiarOrdenamiento('saldo_pendiente')}
                    >
                      <div className="flex items-center justify-end gap-1">
                        Saldo
                        <IconoOrdenamiento campo="saldo_pendiente" />
                      </div>
                    </th>
                    <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase">Estado</th>
                    <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {cuentasFiltradas.map(cuenta => (
                    <tr key={cuenta.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className="font-mono text-xs text-blue-600">{cuenta.numero_consecutivo}</span>
                      </td>
                      <td className="px-3 py-2">
                        <div>
                          <p className="font-medium text-gray-900 text-xs">{cuenta.cliente_nombre}</p>
                          <p className="text-xs text-gray-600">{cuenta.cliente_cedula}</p>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-gray-600 text-xs whitespace-nowrap">
                        {new Date(cuenta.fecha_factura).toLocaleDateString('es-CR')}
                      </td>
                      <td className="px-3 py-2 text-gray-600 text-xs whitespace-nowrap">
                        {new Date(cuenta.fecha_vencimiento).toLocaleDateString('es-CR')}
                      </td>
                      <td className="px-3 py-2 text-gray-600 text-xs whitespace-nowrap">
                        {cuenta.fecha_ultimo_pago ? (
                          <span>
                            {new Date(cuenta.fecha_ultimo_pago).toLocaleDateString('es-CR')}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-gray-900 text-xs whitespace-nowrap">
                        ₡{parseFloat(cuenta.monto_original).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        <span className="font-bold text-sm text-blue-600">
                          ₡{parseFloat(cuenta.saldo_pendiente).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        {getEstadoBadge(cuenta.estado, cuenta.dias_vencidos)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="flex justify-end gap-1">
                          {cuenta.estado !== 'pagada' && (
                            <button
                              onClick={() => abrirModalAbono(cuenta)}
                              className="flex items-center gap-1 px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-xs"
                              title="Registrar Abono"
                            >
                              <Plus size={12} />
                              Abono
                            </button>
                          )}
                          <button
                            onClick={() => abrirModalDetalle(cuenta)}
                            className="flex items-center gap-1 px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-xs"
                            title="Ver Detalle"
                          >
                            <Eye size={12} />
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

        {/* Modal de Registro de Abono */}
        {mostrarModalAbono && cuentaSeleccionada && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full">
              <div className="border-b px-4 py-3 flex items-center justify-between">
                <h2 className="text-xl font-bold">Registrar Abono</h2>
                <button onClick={() => setMostrarModalAbono(false)} className="text-gray-500 hover:text-gray-700">
                  <X size={20} />
                </button>
              </div>

              <div className="p-4">
                {/* Info de la cuenta - en columnas horizontales */}
                <div className="bg-blue-50 p-3 rounded-lg mb-4">
                  <div className="grid grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-gray-600">Cliente</p>
                      <p className="font-bold text-sm text-gray-900">{cuentaSeleccionada.cliente_nombre}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Factura</p>
                      <p className="font-mono text-sm text-gray-900">{cuentaSeleccionada.numero_consecutivo}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Monto Original</p>
                      <p className="font-bold text-sm text-gray-900">
                        ₡{parseFloat(cuentaSeleccionada.monto_original).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Saldo Pendiente</p>
                      <p className="font-bold text-lg text-blue-600">
                        ₡{parseFloat(cuentaSeleccionada.saldo_pendiente).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Formulario - en 2 filas */}
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Monto del Abono *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max={cuentaSeleccionada.saldo_pendiente}
                        value={formAbono.monto}
                        onChange={(e) => setFormAbono({...formAbono, monto: e.target.value})}
                        className="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="0.00"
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
                        className="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Medio de Pago *
                      </label>
                      <select
                        value={formAbono.medio_pago}
                        onChange={(e) => setFormAbono({...formAbono, medio_pago: e.target.value})}
                        className="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="01">Efectivo</option>
                        <option value="02">Tarjeta</option>
                        <option value="03">Cheque</option>
                        <option value="04">Transferencia</option>
                        <option value="05">SINPE</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Referencia
                      </label>
                      <input
                        type="text"
                        value={formAbono.referencia}
                        onChange={(e) => setFormAbono({...formAbono, referencia: e.target.value})}
                        className="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Número de transacción, cheque, etc."
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Notas
                      </label>
                      <input
                        type="text"
                        value={formAbono.notas}
                        onChange={(e) => setFormAbono({...formAbono, notas: e.target.value})}
                        className="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Observaciones adicionales..."
                      />
                    </div>
                  </div>
                </div>

                {/* Botones */}
                <div className="flex gap-3 mt-4 justify-end">
                  <button
                    onClick={() => setMostrarModalAbono(false)}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={registrarAbono}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 text-sm"
                  >
                    <Save size={16} />
                    Guardar Abono
                  </button>
                </div>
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