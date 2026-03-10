import React, { useState, useEffect } from 'react';
import { FileText, Search, Download, Filter, FileDown } from 'lucide-react';
import { useCompania } from '../context/CompaniaContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function ReporteFacturas() {
  const { companiaId } = useCompania();
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filtros, setFiltros] = useState({
    fecha_desde: '',
    fecha_hasta: '',
    numero_consecutivo: '',
    cliente_cedula: '',
    cliente_nombre: ''
  });

  const buscarFacturas = async () => {
    try {
      setLoading(true);
      let url = `${API_URL}/facturas?compania_id=${companiaId}`;
      
      if (filtros.fecha_desde) url += `&fecha_desde=${filtros.fecha_desde}`;
      if (filtros.fecha_hasta) url += `&fecha_hasta=${filtros.fecha_hasta}`;
      if (filtros.numero_consecutivo) url += `&numero_consecutivo=${filtros.numero_consecutivo}`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.success) {
        let resultado = data.data;
        
        if (filtros.cliente_cedula) {
          resultado = resultado.filter(f => 
            f.cliente_cedula?.includes(filtros.cliente_cedula)
          );
        }
        
        if (filtros.cliente_nombre) {
          resultado = resultado.filter(f => 
            f.cliente_nombre?.toLowerCase().includes(filtros.cliente_nombre.toLowerCase())
          );
        }
        
        setFacturas(resultado);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const limpiarFiltros = () => {
    setFiltros({
      fecha_desde: '',
      fecha_hasta: '',
      numero_consecutivo: '',
      cliente_cedula: '',
      cliente_nombre: ''
    });
    setFacturas([]);
  };

  const calcularTotales = () => {
    const total = facturas.reduce((sum, f) => sum + parseFloat(f.total || 0), 0);
    const subtotal = facturas.reduce((sum, f) => sum + parseFloat(f.subtotal || 0), 0);
    const impuesto = facturas.reduce((sum, f) => sum + parseFloat(f.impuesto || 0), 0);
    return { total, subtotal, impuesto };
  };

  const descargarXML = async (facturaId, consecutivo) => {
    try {
      const response = await fetch(`${API_URL}/facturas/${facturaId}/xml`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${consecutivo}.xml`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      alert('Error al descargar XML: ' + error.message);
    }
  };

  const descargarPDF = async (facturaId, consecutivo) => {
    try {
      const response = await fetch(`${API_URL}/facturas/${facturaId}/pdf`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${consecutivo}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      alert('Error al descargar PDF: ' + error.message);
    }
  };

  const totales = calcularTotales();

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center gap-3">
            <FileText size={32} className="text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Reportes de Facturas</h1>
              <p className="text-gray-600">Consulta y analiza tus facturas</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Filter size={20} className="text-blue-600" />
            <h2 className="text-xl font-bold">Filtros de Búsqueda</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fecha Desde
              </label>
              <input
                type="date"
                value={filtros.fecha_desde}
                onChange={(e) => setFiltros({...filtros, fecha_desde: e.target.value})}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fecha Hasta
              </label>
              <input
                type="date"
                value={filtros.fecha_hasta}
                onChange={(e) => setFiltros({...filtros, fecha_hasta: e.target.value})}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Número de Factura
              </label>
              <input
                type="text"
                value={filtros.numero_consecutivo}
                onChange={(e) => setFiltros({...filtros, numero_consecutivo: e.target.value})}
                className="w-full px-4 py-2 border rounded-lg"
                placeholder="00100001010000000001"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cédula Cliente
              </label>
              <input
                type="text"
                value={filtros.cliente_cedula}
                onChange={(e) => setFiltros({...filtros, cliente_cedula: e.target.value})}
                className="w-full px-4 py-2 border rounded-lg"
                placeholder="603510389"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nombre Cliente
              </label>
              <input
                type="text"
                value={filtros.cliente_nombre}
                onChange={(e) => setFiltros({...filtros, cliente_nombre: e.target.value})}
                className="w-full px-4 py-2 border rounded-lg"
                placeholder="Daniel Rodriguez"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={buscarFacturas}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <Search size={20} />
              {loading ? 'Buscando...' : 'Buscar'}
            </button>
            <button
              onClick={limpiarFiltros}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Limpiar
            </button>
          </div>
        </div>

        {facturas.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Total Facturas</p>
                <p className="text-3xl font-bold text-gray-900">{facturas.length}</p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Subtotal</p>
                <p className="text-3xl font-bold text-gray-900">
                  ₡{totales.subtotal.toLocaleString('es-CR', {minimumFractionDigits: 2})}
                </p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Total General</p>
                <p className="text-3xl font-bold text-blue-600">
                  ₡{totales.total.toLocaleString('es-CR', {minimumFractionDigits: 2})}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Factura</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cliente</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {facturas.map(factura => (
                      <tr key={factura.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <span className="font-mono text-sm">{factura.numero_consecutivo}</span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {new Date(factura.fecha_emision).toLocaleDateString('es-CR')}
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-medium text-gray-900">{factura.cliente_nombre}</p>
                          <p className="text-xs text-gray-600">{factura.cliente_cedula}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 text-xs rounded ${
                            factura.condicion_venta === '01' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-orange-100 text-orange-800'
                          }`}>
                            {factura.condicion_venta === '01' ? 'Contado' : 'Crédito'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-gray-900">
                          ₡{parseFloat(factura.total).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`px-2 py-1 text-xs rounded ${
                            factura.estado_hacienda === 'aceptado' 
                              ? 'bg-green-100 text-green-800' 
                              : factura.estado_hacienda === 'rechazado'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {factura.estado_hacienda}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => descargarXML(factura.id, factura.numero_consecutivo)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                              title="Descargar XML"
                            >
                              <FileDown size={18} />
                            </button>
                            <button
                              onClick={() => descargarPDF(factura.id, factura.numero_consecutivo)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded"
                              title="Descargar PDF"
                            >
                              <FileText size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {!loading && facturas.length === 0 && (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <FileText size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">No se encontraron facturas con los filtros aplicados</p>
          </div>
        )}
      </div>
    </div>
  );
}