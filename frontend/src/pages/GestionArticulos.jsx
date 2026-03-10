import React, { useState, useEffect } from 'react';
import { Package, Plus, Edit2, Trash2, Search, Save, X } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function GestionArticulos() {
  const [companiaId] = useState(1);
  const [articulos, setArticulos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [editando, setEditando] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [formData, setFormData] = useState({
    codigo: '',
    descripcion: '',
    codigo_cabys: '',
    unidad_medida: 'Unid',
    precio_unitario: '',
    tipo_precio: 'fijo',
    aplica_impuesto: true,
    tarifa_impuesto: 13.00,
    tipo_tarifa: '08'
  });

  useEffect(() => {
    cargarArticulos();
  }, []);

  const cargarArticulos = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/articulos?compania_id=${companiaId}`);
      const data = await response.json();
      if (data.success) {
        setArticulos(data.data);
      }
    } catch (error) {
      console.error('Error al cargar artículos:', error);
    } finally {
      setLoading(false);
    }
  };

  const abrirModal = (articulo = null) => {
    if (articulo) {
      setFormData(articulo);
      setEditando(true);
    } else {
      setFormData({
        codigo: '',
        descripcion: '',
        codigo_cabys: '',
        unidad_medida: 'Unid',
        precio_unitario: '',
        tipo_precio: 'fijo',
        aplica_impuesto: true,
        tarifa_impuesto: 13.00,
        tipo_tarifa: '08'
      });
      setEditando(false);
    }
    setMostrarModal(true);
  };

  const cerrarModal = () => {
    setMostrarModal(false);
  };

  const guardarArticulo = async (e) => {
    e.preventDefault();
    
    try {
      const url = editando 
        ? `${API_URL}/articulos/${formData.id}`
        : `${API_URL}/articulos`;
      
      const method = editando ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, compania_id: companiaId })
      });

      const data = await response.json();

      if (data.success) {
        alert(editando ? '✅ Artículo actualizado' : '✅ Artículo creado');
        cerrarModal();
        cargarArticulos();
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al guardar: ' + error.message);
    }
  };

  const eliminarArticulo = async (id) => {
    if (!confirm('¿Está seguro de eliminar este artículo?')) return;

    try {
      const response = await fetch(`${API_URL}/articulos/${id}`, {
        method: 'DELETE'
      });

      const data = await response.json();

      if (data.success) {
        alert('✅ Artículo eliminado');
        cargarArticulos();
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al eliminar: ' + error.message);
    }
  };

  const articulosFiltrados = articulos.filter(articulo =>
    articulo.descripcion.toLowerCase().includes(busqueda.toLowerCase()) ||
    articulo.codigo.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Package size={32} className="text-blue-600" />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Gestión de Artículos</h1>
                <p className="text-gray-600">Administra tu catálogo de productos</p>
              </div>
            </div>
            <button
              onClick={() => abrirModal()}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus size={20} />
              Nuevo Artículo
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Buscar por descripción o código..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border rounded-lg"
            />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <p className="text-gray-500">Cargando artículos...</p>
            </div>
          ) : articulosFiltrados.length === 0 ? (
            <div className="p-12 text-center">
              <Package size={48} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No hay artículos registrados</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Código</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descripción</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">CABYS</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">U.Medida</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Precio</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">IVA</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {articulosFiltrados.map(articulo => (
                    <tr key={articulo.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <span className="font-mono font-medium text-gray-900">{articulo.codigo}</span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-900">{articulo.descripcion}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-sm text-gray-600">{articulo.codigo_cabys}</span>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{articulo.unidad_medida}</td>
                      <td className="px-6 py-4 text-right font-bold text-gray-900">
                        ₡{parseFloat(articulo.precio_unitario).toLocaleString('es-CR', {minimumFractionDigits: 2})}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {articulo.aplica_impuesto ? (
                          <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">
                            {articulo.tarifa_impuesto}%
                          </span>
                        ) : (
                          <span className="px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded">
                            Exento
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => abrirModal(articulo)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button
                            onClick={() => eliminarArticulo(articulo.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 size={18} />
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

        {mostrarModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
                <h2 className="text-2xl font-bold">
                  {editando ? 'Editar Artículo' : 'Nuevo Artículo'}
                </h2>
                <button onClick={cerrarModal} className="text-gray-500 hover:text-gray-700">
                  <X size={24} />
                </button>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Código *
                    </label>
                    <input
                      type="text"
                      value={formData.codigo}
                      onChange={(e) => setFormData({...formData, codigo: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="ART001"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Código CABYS *
                    </label>
                    <input
                      type="text"
                      value={formData.codigo_cabys}
                      onChange={(e) => setFormData({...formData, codigo_cabys: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg font-mono"
                      placeholder="1234567890123"
                      maxLength={13}
                      required
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Descripción *
                    </label>
                    <input
                      type="text"
                      value={formData.descripcion}
                      onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="Descripción del producto"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Unidad de Medida *
                    </label>
                    <select
                      value={formData.unidad_medmedida}
                      onChange={(e) => setFormData({...formData, unidad_medida: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                    >
                      <option value="Unid">Unidad</option>
                      <option value="Sp">Servicio Profesional</option>
                      <option value="m">Metro</option>
                      <option value="kg">Kilogramo</option>
                      <option value="L">Litro</option>
                      <option value="h">Hora</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tipo de Precio *
                    </label>
                    <select
                      value={formData.tipo_precio}
                      onChange={(e) => setFormData({...formData, tipo_precio: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                    >
                      <option value="fijo">Precio Fijo</option>
                      <option value="variable">Precio Variable</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Precio Unitario {formData.tipo_precio === 'variable' && '(Referencial)'}*
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.precio_unitario}
                      onChange={(e) => setFormData({...formData, precio_unitario: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="0.00"
                      required
                    />
                    {formData.tipo_precio === 'variable' && (
                      <p className="text-xs text-gray-500 mt-1">El precio se definirá en el POS</p>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.aplica_impuesto}
                        onChange={(e) => setFormData({...formData, aplica_impuesto: e.target.checked})}
                        className="w-4 h-4"
                      />
                      <span className="text-sm font-medium">Aplica IVA</span>
                    </label>
                  </div>

                  {formData.aplica_impuesto && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Tarifa de Impuesto (%)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.tarifa_impuesto}
                        onChange={(e) => setFormData({...formData, tarifa_impuesto: e.target.value})}
                        className="w-full px-4 py-2 border rounded-lg"
                      />
                    </div>
                  )}
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={(e) => { e.preventDefault(); guardarArticulo(e); }}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Save size={20} />
                    {editando ? 'Actualizar' : 'Guardar'}
                  </button>
                  <button
                    onClick={cerrarModal}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}