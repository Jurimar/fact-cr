import React, { useState, useEffect } from 'react';
import { FileText, Search, Filter, FileDown, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { useCompania } from '../context/CompaniaContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function ReporteFacturas() {
  const { companiaId } = useCompania();
  const [facturas, setFacturas] = useState([]);
  const [facturasFiltradas, setFacturasFiltradas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [ordenamiento, setOrdenamiento] = useState({ campo: 'fecha_emision', direccion: 'desc' });
  const [filtros, setFiltros] = useState({
    fecha_desde: '',
    fecha_hasta: '',
    numero_consecutivo: '',
    cliente_cedula: '',
    cliente_nombre: '',
    tipo_documento: '', // FE o TE
    condicion_venta: '' // Contado o Crédito
  });

  useEffect(() => {
    aplicarFiltrosYOrdenamiento();
  }, [facturas, filtros, ordenamiento]);

  const buscarFacturas = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      let url = `${API_URL}/facturas?compania_id=${companiaId}`;
      
      if (filtros.fecha_desde) url += `&fecha_desde=${filtros.fecha_desde}`;
      if (filtros.fecha_hasta) url += `&fecha_hasta=${filtros.fecha_hasta}`;
      if (filtros.numero_consecutivo) url += `&numero_consecutivo=${filtros.numero_consecutivo}`;
      
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      
      if (data.success) {
        setFacturas(data.data);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const aplicarFiltrosYOrdenamiento = () => {
    let resultado = [...facturas];

    // Aplicar filtros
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

    if (filtros.tipo_documento) {
      resultado = resultado.filter(f => f.tipo_documento === filtros.tipo_documento);
    }

    if (filtros.condicion_venta) {
      resultado = resultado.filter(f => f.condicion_venta === filtros.condicion_venta);
    }

    // Aplicar ordenamiento
    resultado.sort((a, b) => {
      let valorA, valorB;

      switch (ordenamiento.campo) {
        case 'fecha_emision':
          valorA = new Date(a.fecha_emision);
          valorB = new Date(b.fecha_emision);
          break;
        case 'numero_consecutivo':
          valorA = a.numero_consecutivo;
          valorB = b.numero_consecutivo;
          break;
        case 'cliente_nombre':
          valorA = a.cliente_nombre?.toLowerCase() || '';
          valorB = b.cliente_nombre?.toLowerCase() || '';
          break;
        case 'total':
          valorA = parseFloat(a.total);
          valorB = parseFloat(b.total);
          break;
        case 'estado_hacienda':
          valorA = a.estado_hacienda;
          valorB = b.estado_hacienda;
          break;
        default:
          return 0;
      }

      if (valorA < valorB) return ordenamiento.direccion === 'asc' ? -1 : 1;
      if (valorA > valorB) return ordenamiento.direccion === 'asc' ? 1 : -1;
      return 0;
    });

    setFacturasFiltradas(resultado);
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
    setFiltros({
      fecha_desde: '',
      fecha_hasta: '',
      numero_consecutivo: '',
      cliente_cedula: '',
      cliente_nombre: '',
      tipo_documento: '',
      condicion_venta: ''
    });
    setFacturas([]);
  };

  const calcularTotales = () => {
    const total = facturasFiltradas.reduce((sum, f) => sum + parseFloat(f.total || 0), 0);
    const subtotal = facturasFiltradas.reduce((sum, f) => sum + parseFloat(f.subtotal || 0), 0);
    const impuesto = facturasFiltradas.reduce((sum, f) => sum + parseFloat(f.impuesto || 0), 0);
    return { total, subtotal, impuesto };
  };

  const descargarXML = async (facturaId, consecutivo) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/facturas/${facturaId}/xml`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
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
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/facturas/${facturaId}/pdf`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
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

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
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
                Tipo de Documento
              </label>
              <select
                value={filtros.tipo_documento}
                onChange={(e) => setFiltros({...filtros, tipo_documento: e.target.value})}
                className="w-full px-4 py-2 border rounded-lg"
              >
                <option value="">Todos</option>
                <option value="01">Factura Electrónica (FE)</option>
                <option value="04">Tiquete Electrónico (TE)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Condición de Venta
              </label>
              <select
                value={filtros.condicion_venta}
                onChange={(e) => setFiltros({...filtros, condicion_venta: e.target.value})}
                className="w-full px-4 py-2 border rounded-lg"
              >
                <option value="">Todas</option>
                <option value="01">Contado</option>
                <option value="02">Crédito</option>
              </select>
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

        {facturasFiltradas.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Total Facturas</p>
                <p className="text-3xl font-bold text-gray-900">{facturasFiltradas.length}</p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Subtotal</p>
                <p className="text-3xl font-bold text-gray-900">
                  ₡{totales.subtotal.toLocaleString('es-CR', {minimumFractionDigits: 2})}
                </p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">IVA</p>
                <p className="text-3xl font-bold text-gray-900">
                  ₡{totales.impuesto.toLocaleString('es-CR', {minimumFractionDigits: 2})}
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
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100"
                        onClick={() => cambiarOrdenamiento('numero_consecutivo')}
                      >
                        <div className="flex items-center gap-1">
                          Factura
                          <IconoOrdenamiento campo="numero_consecutivo" />
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100"
                        onClick={() => cambiarOrdenamiento('fecha_emision')}
                      >
                        <div className="flex items-center gap-1">
                          Fecha
                          <IconoOrdenamiento campo="fecha_emision" />
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100"
                        onClick={() => cambiarOrdenamiento('cliente_nombre')}
                      >
                        <div className="flex items-center gap-1">
                          Cliente
                          <IconoOrdenamiento campo="cliente_nombre" />
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo Doc</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Condición</th>
                      <th 
                        className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100"
                        onClick={() => cambiarOrdenamiento('total')}
                      >
                        <div className="flex items-center justify-end gap-1">
                          Total
                          <IconoOrdenamiento campo="total" />
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100"
                        onClick={() => cambiarOrdenamiento('estado_hacienda')}
                      >
                        <div className="flex items-center justify-center gap-1">
                          Estado
                          <IconoOrdenamiento campo="estado_hacienda" />
                        </div>
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {facturasFiltradas.map(factura => (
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
                            factura.tipo_documento === '01' 
                              ? 'bg-purple-100 text-purple-800' 
                              : 'bg-indigo-100 text-indigo-800'
                          }`}>
                            {factura.tipo_documento === '01' ? 'FE' : 'TE'}
                          </span>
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

        {!loading && facturasFiltradas.length === 0 && facturas.length === 0 && (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <FileText size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">No se encontraron facturas con los filtros aplicados</p>
          </div>
        )}
      </div>
    </div>
  );
}