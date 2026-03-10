import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, Clock, RefreshCw, Send } from 'lucide-react';
import { useCompania } from '../context/CompaniaContext'; // ⬅️ AGREGAR ESTO

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function MonitorHacienda() {
  const { companiaId } = useCompania(); // ⬅️ AGREGAR ESTO
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState('todas');
  const [procesando, setProcesando] = useState({});

  useEffect(() => {
    cargarFacturas();
  }, [filtro, companiaId]); // ⬅️ AGREGAR companiaId

  const cargarFacturas = async () => {
    try {
      setLoading(true);
      // ⬅️ SIEMPRE PASAR compania_id
      let url = `${API_URL}/facturas?compania_id=${companiaId}`;
      if (filtro !== 'todas') {
        url += `&estado_hacienda=${filtro}`;
      }
      const response = await fetch(url);
      const data = await response.json();
      setFacturas(data.data || []);
    } catch (error) {
      console.error('Error al cargar facturas:', error);
    } finally {
      setLoading(false);
    }
  };

  const enviarFactura = async (id) => {
    try {
      setProcesando(prev => ({ ...prev, [id]: true }));
      const response = await fetch(`${API_URL}/facturas/${id}/enviar-hacienda`, {
        method: 'POST'
      });
      const data = await response.json();
      
      if (data.success) {
        alert('✅ Factura enviada exitosamente a Hacienda');
        cargarFacturas();
      } else {
        alert(`❌ Error: ${data.mensaje}`);
      }
    } catch (error) {
      alert('Error al enviar factura');
    } finally {
      setProcesando(prev => ({ ...prev, [id]: false }));
    }
  };

  const reprocesarFactura = async (id) => {
    if (!confirm('¿Desea reprocesar esta factura?')) return;
    
    try {
      setProcesando(prev => ({ ...prev, [id]: true }));
      const response = await fetch(`${API_URL}/facturas/${id}/reprocesar`, {
        method: 'POST'
      });
      const data = await response.json();
      
      if (data.success) {
        alert('✅ Factura reprocesada exitosamente');
        cargarFacturas();
      } else {
        alert(`❌ Error: ${data.mensaje}`);
      }
    } catch (error) {
      alert('Error al reprocesar factura');
    } finally {
      setProcesando(prev => ({ ...prev, [id]: false }));
    }
  };

  const getEstadoBadge = (estado) => {
    const estados = {
      pendiente: { color: 'bg-yellow-100 text-yellow-800', icon: Clock, text: 'Pendiente' },
      procesando: { color: 'bg-blue-100 text-blue-800', icon: RefreshCw, text: 'Procesando' },
      aceptado: { color: 'bg-green-100 text-green-800', icon: CheckCircle, text: 'Aceptado' },
      rechazado: { color: 'bg-red-100 text-red-800', icon: AlertCircle, text: 'Rechazado' }
    };
    
    const config = estados[estado] || estados.pendiente;
    const Icon = config.icon;
    
    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${config.color}`}>
        <Icon size={14} />
        {config.text}
      </span>
    );
  };

  const facturasFiltradas = facturas;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold text-gray-900">Monitor de Facturas Hacienda</h1>
            <button
              onClick={cargarFacturas}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <RefreshCw size={16} />
              Actualizar
            </button>
          </div>

          {/* Filtros */}
          <div className="flex gap-2">
            {['todas', 'pendiente', 'procesando', 'aceptado', 'rechazado'].map(estado => (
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

        {/* Estadísticas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="text-sm text-gray-600 mb-1">Total</div>
            <div className="text-3xl font-bold text-gray-900">{facturas.length}</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="text-sm text-gray-600 mb-1">Pendientes</div>
            <div className="text-3xl font-bold text-yellow-600">
              {facturas.filter(f => f.estado_hacienda === 'pendiente').length}
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="text-sm text-gray-600 mb-1">Aceptadas</div>
            <div className="text-3xl font-bold text-green-600">
              {facturas.filter(f => f.estado_hacienda === 'aceptado').length}
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="text-sm text-gray-600 mb-1">Rechazadas</div>
            <div className="text-3xl font-bold text-red-600">
              {facturas.filter(f => f.estado_hacienda === 'rechazado').length}
            </div>
          </div>
        </div>

        {/* Tabla de Facturas */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-gray-500">
              <RefreshCw className="animate-spin mx-auto mb-4" size={40} />
              <p>Cargando facturas...</p>
            </div>
          ) : facturasFiltradas.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <p>No hay facturas para mostrar</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Consecutivo</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cliente</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Monto</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mensaje</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {facturasFiltradas.map((factura) => (
                    <tr key={factura.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {factura.numero_consecutivo}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <div>{factura.cliente_nombre}</div>
                        <div className="text-xs text-gray-500">{factura.cliente_cedula}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(factura.fecha_emision).toLocaleDateString('es-CR')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        ₡{parseFloat(factura.total).toLocaleString('es-CR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getEstadoBadge(factura.estado_hacienda)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                        {factura.mensaje_hacienda || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        {factura.estado_hacienda === 'pendiente' && (
                          <button
                            onClick={() => enviarFactura(factura.id)}
                            disabled={procesando[factura.id]}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
                          >
                            <Send size={14} />
                            Enviar
                          </button>
                        )}
                        {factura.estado_hacienda === 'rechazado' && (
                          <button
                            onClick={() => reprocesarFactura(factura.id)}
                            disabled={procesando[factura.id]}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-orange-600 text-white rounded hover:bg-orange-700 disabled:opacity-50 transition-colors"
                          >
                            <RefreshCw size={14} />
                            Reprocesar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}