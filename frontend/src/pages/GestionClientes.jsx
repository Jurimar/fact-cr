import React, { useState, useEffect } from 'react';
import { Users, Plus, Edit2, Trash2, Search, Save, X } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function GestionClientes() {
  const [companiaId] = useState(1); // Por ahora fijo
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [editando, setEditando] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [formData, setFormData] = useState({
    nombre: '',
    cedula: '',
    tipo_identificacion: '01',
    tipo_documento_preferido: '01',
    correo: '',
    telefono: '',
    provincia: '',
    canton: '',
    distrito: '',
    barrio: '',
    otras_senas: '',
    actividad_economica: ''
  });

  useEffect(() => {
    cargarClientes();
  }, []);

  const cargarClientes = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/clientes?compania_id=${companiaId}`);
      const data = await response.json();
      if (data.success) {
        setClientes(data.data);
      }
    } catch (error) {
      console.error('Error al cargar clientes:', error);
    } finally {
      setLoading(false);
    }
  };

  const abrirModal = (cliente = null) => {
    if (cliente) {
      setFormData(cliente);
      setEditando(true);
    } else {
      setFormData({
        nombre: '',
        cedula: '',
        tipo_identificacion: '01',
        tipo_documento_preferido: '01',
        correo: '',
        telefono: '',
        provincia: '',
        canton: '',
        distrito: '',
        barrio: '',
        otras_senas: '',
        actividad_economica: ''
      });
      setEditando(false);
    }
    setMostrarModal(true);
  };

  const cerrarModal = () => {
    setMostrarModal(false);
    setFormData({
      nombre: '',
      cedula: '',
      tipo_identificacion: '01',
      correo: '',
      telefono: '',
      provincia: '',
      canton: '',
      distrito: '',
      barrio: '',
      otras_senas: '',
      actividad_economica: ''
    });
  };

  const guardarCliente = async (e) => {
    e.preventDefault();
    
    try {
      const url = editando 
        ? `${API_URL}/clientes/${formData.id}`
        : `${API_URL}/clientes`;
      
      const method = editando ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, compania_id: companiaId })
      });

      const data = await response.json();

      if (data.success) {
        alert(editando ? '✅ Cliente actualizado' : '✅ Cliente creado');
        cerrarModal();
        cargarClientes();
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al guardar: ' + error.message);
    }
  };

  const eliminarCliente = async (id) => {
    if (!confirm('¿Está seguro de eliminar este cliente?')) return;

    try {
      const response = await fetch(`${API_URL}/clientes/${id}`, {
        method: 'DELETE'
      });

      const data = await response.json();

      if (data.success) {
        alert('✅ Cliente eliminado');
        cargarClientes();
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al eliminar: ' + error.message);
    }
  };

  const clientesFiltrados = clientes.filter(cliente =>
    cliente.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    cliente.cedula.includes(busqueda)
  );

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Users size={32} className="text-blue-600" />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Gestión de Clientes</h1>
                <p className="text-gray-600">Administra tu cartera de clientes</p>
              </div>
            </div>
            <button
              onClick={() => abrirModal()}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus size={20} />
              Nuevo Cliente
            </button>
          </div>
        </div>

        {/* Búsqueda */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Buscar por nombre o cédula..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border rounded-lg"
            />
          </div>
        </div>

        {/* Tabla de Clientes */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <p className="text-gray-500">Cargando clientes...</p>
            </div>
          ) : clientesFiltrados.length === 0 ? (
            <div className="p-12 text-center">
              <Users size={48} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No hay clientes registrados</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cédula</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Correo</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Teléfono</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {clientesFiltrados.map(cliente => (
                    <tr key={cliente.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-900">{cliente.nombre}</p>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{cliente.cedula}</td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                          {cliente.tipo_identificacion === '01' ? 'Física' : 
                           cliente.tipo_identificacion === '02' ? 'Jurídica' : 
                           cliente.tipo_identificacion === '03' ? 'DIMEX' : 'NITE'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{cliente.correo || '-'}</td>
                      <td className="px-6 py-4 text-gray-600">{cliente.telefono || '-'}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => abrirModal(cliente)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                            title="Editar"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button
                            onClick={() => eliminarCliente(cliente.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded"
                            title="Eliminar"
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

        {/* Modal de Formulario */}
        {mostrarModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
                <h2 className="text-2xl font-bold">
                  {editando ? 'Editar Cliente' : 'Nuevo Cliente'}
                </h2>
                <button onClick={cerrarModal} className="text-gray-500 hover:text-gray-700">
                  <X size={24} />
                </button>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nombre Completo / Razón Social *
                    </label>
                    <input
                      type="text"
                      value={formData.nombre}
                      onChange={(e) => setFormData({...formData, nombre: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tipo de Identificación *
                    </label>
                    <select
                      value={formData.tipo_identificacion}
                      onChange={(e) => setFormData({...formData, tipo_identificacion: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    >
                      <option value="01">Física</option>
                      <option value="02">Jurídica</option>
                      <option value="03">DIMEX</option>
                      <option value="04">NITE</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tipo de Documento Preferido *
                    </label>
                    <select
                      value={formData.tipo_documento_preferido}
                      onChange={(e) => setFormData({...formData, tipo_documento_preferido: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    >
                      <option value="01">Factura Electrónica (FE)</option>
                      <option value="04">Tiquete Electrónico (TE)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cédula / Identificación *
                    </label>
                    <input
                      type="text"
                      value={formData.cedula}
                      onChange={(e) => setFormData({...formData, cedula: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="000000000"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Correo Electrónico
                    </label>
                    <input
                      type="email"
                      value={formData.correo}
                      onChange={(e) => setFormData({...formData, correo: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="cliente@correo.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Teléfono
                    </label>
                    <input
                      type="text"
                      value={formData.telefono}
                      onChange={(e) => setFormData({...formData, telefono: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="22223333"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Provincia
                    </label>
                    <input
                      type="text"
                      value={formData.provincia}
                      onChange={(e) => setFormData({...formData, provincia: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="San José"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cantón
                    </label>
                    <input
                      type="text"
                      value={formData.canton}
                      onChange={(e) => setFormData({...formData, canton: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="San José"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Distrito
                    </label>
                    <input
                      type="text"
                      value={formData.distrito}
                      onChange={(e) => setFormData({...formData, distrito: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="Carmen"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Barrio
                    </label>
                    <input
                      type="text"
                      value={formData.barrio}
                      onChange={(e) => setFormData({...formData, barrio: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="01"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Otras Señas
                    </label>
                    <textarea
                      value={formData.otras_senas}
                      onChange={(e) => setFormData({...formData, otras_senas: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      rows="2"
                      placeholder="100 metros norte de..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Actividad Económica
                    </label>
                    <input
                      type="text"
                      value={formData.actividad_economica}
                      onChange={(e) => setFormData({...formData, actividad_economica: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="620100"
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={(e) => { e.preventDefault(); guardarCliente(e); }}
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