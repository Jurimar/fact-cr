import React, { useState, useEffect } from 'react';
import { Shield, Plus, Edit2, Trash2, Search, Save, X, AlertCircle, CheckCircle, Clock, FileText } from 'lucide-react';
import { useCompania } from '../context/CompaniaContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function GestionExoneraciones() {
  const { companiaId } = useCompania();
  const [exoneraciones, setExoneraciones] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [articulos, setArticulos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [mostrarModalDetalle, setMostrarModalDetalle] = useState(false);
  const [editando, setEditando] = useState(false);
  const [exoneracionSeleccionada, setExoneracionSeleccionada] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroVigencia, setFiltroVigencia] = useState('todas'); // todas, vigentes, vencidas
  const [formData, setFormData] = useState({
    cliente_id: '',
    tipo_documento: '01',
    numero_documento: '',
    nombre_institucion: '',
    fecha_emision: new Date().toISOString().split('T')[0],
    porcentaje_exoneracion: '100',
    fecha_inicio: new Date().toISOString().split('T')[0],
    fecha_vencimiento: '',
    notas: '',
    articulos_seleccionados: []
  });

  useEffect(() => {
    cargarDatos();
  }, [companiaId]);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      await Promise.all([
        cargarExoneraciones(),
        cargarClientes(),
        cargarArticulos()
      ]);
    } finally {
      setLoading(false);
    }
  };

  const cargarExoneraciones = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/exoneraciones?compania_id=${companiaId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setExoneraciones(data.data);
      }
    } catch (error) {
      console.error('Error al cargar exoneraciones:', error);
    }
  };

  const cargarClientes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/clientes?compania_id=${companiaId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setClientes(data.data);
      }
    } catch (error) {
      console.error('Error al cargar clientes:', error);
    }
  };

  const cargarArticulos = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/articulos?compania_id=${companiaId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setArticulos(data.data);
      }
    } catch (error) {
      console.error('Error al cargar artículos:', error);
    }
  };

  const abrirModal = async (exoneracion = null) => {
    if (exoneracion) {
      // Cargar detalle completo
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_URL}/exoneraciones/${exoneracion.id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        
        if (data.success) {
          setFormData({
            cliente_id: data.data.cliente_id,
            tipo_documento: data.data.tipo_documento,
            numero_documento: data.data.numero_documento,
            nombre_institucion: data.data.nombre_institucion,
            fecha_emision: data.data.fecha_emision,
            porcentaje_exoneracion: data.data.porcentaje_exoneracion,
            fecha_inicio: data.data.fecha_inicio,
            fecha_vencimiento: data.data.fecha_vencimiento,
            notas: data.data.notas || '',
            articulos_seleccionados: data.data.articulos.map(a => a.articulo_id)
          });
          setExoneracionSeleccionada(exoneracion);
          setEditando(true);
        }
      } catch (error) {
        console.error('Error:', error);
      }
    } else {
      // Calcular fecha de vencimiento por defecto (1 año)
      const fechaVencimiento = new Date();
      fechaVencimiento.setFullYear(fechaVencimiento.getFullYear() + 1);
      
      setFormData({
        cliente_id: '',
        tipo_documento: '01',
        numero_documento: '',
        nombre_institucion: '',
        fecha_emision: new Date().toISOString().split('T')[0],
        porcentaje_exoneracion: '100',
        fecha_inicio: new Date().toISOString().split('T')[0],
        fecha_vencimiento: fechaVencimiento.toISOString().split('T')[0],
        notas: '',
        articulos_seleccionados: []
      });
      setExoneracionSeleccionada(null);
      setEditando(false);
    }
    setMostrarModal(true);
  };

  const cerrarModal = () => {
    setMostrarModal(false);
    setFormData({
      cliente_id: '',
      tipo_documento: '01',
      numero_documento: '',
      nombre_institucion: '',
      fecha_emision: new Date().toISOString().split('T')[0],
      porcentaje_exoneracion: '100',
      fecha_inicio: new Date().toISOString().split('T')[0],
      fecha_vencimiento: '',
      notas: '',
      articulos_seleccionados: []
    });
  };

  const toggleArticulo = (articuloId) => {
    setFormData(prev => ({
      ...prev,
      articulos_seleccionados: prev.articulos_seleccionados.includes(articuloId)
        ? prev.articulos_seleccionados.filter(id => id !== articuloId)
        : [...prev.articulos_seleccionados, articuloId]
    }));
  };

  const seleccionarTodos = () => {
    setFormData(prev => ({
      ...prev,
      articulos_seleccionados: articulos.map(a => a.id)
    }));
  };

  const deseleccionarTodos = () => {
    setFormData(prev => ({
      ...prev,
      articulos_seleccionados: []
    }));
  };

  const guardarExoneracion = async () => {
    try {
      if (!formData.cliente_id || !formData.numero_documento || !formData.nombre_institucion) {
        alert('Debe completar todos los campos obligatorios');
        return;
      }

      if (formData.articulos_seleccionados.length === 0) {
        alert('Debe seleccionar al menos un artículo');
        return;
      }

      const token = localStorage.getItem('token');
      const url = editando
        ? `${API_URL}/exoneraciones/${exoneracionSeleccionada.id}`
        : `${API_URL}/exoneraciones`;

      const method = editando ? 'PUT' : 'POST';

      const payload = {
        ...formData,
        compania_id: companiaId,
        articulos: formData.articulos_seleccionados
      };

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (data.success) {
        alert(editando ? '✅ Exoneración actualizada' : '✅ Exoneración creada');
        cerrarModal();
        cargarExoneraciones();
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al guardar: ' + error.message);
    }
  };

  const eliminarExoneracion = async (id) => {
    if (!confirm('¿Está seguro de eliminar esta exoneración?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/exoneraciones/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();

      if (data.success) {
        alert('✅ Exoneración eliminada');
        cargarExoneraciones();
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al eliminar');
    }
  };

  const verDetalle = async (exoneracion) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/exoneraciones/${exoneracion.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      
      if (data.success) {
        setExoneracionSeleccionada(data.data);
        setMostrarModalDetalle(true);
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const getEstadoVigencia = (exoneracion) => {
    const hoy = new Date();
    const inicio = new Date(exoneracion.fecha_inicio);
    const vencimiento = new Date(exoneracion.fecha_vencimiento);

    if (!exoneracion.activo) {
      return { estado: 'inactiva', color: 'bg-gray-100 text-gray-800', icono: AlertCircle };
    }

    if (hoy < inicio) {
      return { estado: 'pendiente', color: 'bg-blue-100 text-blue-800', icono: Clock };
    }

    if (hoy > vencimiento) {
      return { estado: 'vencida', color: 'bg-red-100 text-red-800', icono: AlertCircle };
    }

    const diasRestantes = exoneracion.dias_para_vencer;
    if (diasRestantes <= 30) {
      return { estado: `vigente (${diasRestantes}d)`, color: 'bg-yellow-100 text-yellow-800', icono: Clock };
    }

    return { estado: 'vigente', color: 'bg-green-100 text-green-800', icono: CheckCircle };
  };

  const exoneracionesFiltradas = exoneraciones.filter(e => {
    const coincideBusqueda = 
      e.cliente_nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
      e.numero_documento?.toLowerCase().includes(busqueda.toLowerCase()) ||
      e.nombre_institucion?.toLowerCase().includes(busqueda.toLowerCase());

    if (!coincideBusqueda) return false;

    if (filtroVigencia === 'vigentes') return e.vigente && e.activo;
    if (filtroVigencia === 'vencidas') return !e.vigente || !e.activo;
    
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield size={32} className="text-blue-600" />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Gestión de Exoneraciones</h1>
                <p className="text-gray-600">Administra las exoneraciones de impuestos</p>
              </div>
            </div>
            <button
              onClick={() => abrirModal()}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus size={20} />
              Nueva Exoneración
            </button>
          </div>
        </div>

        {/* Resumen */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-blue-500">
            <p className="text-sm text-gray-600 mb-1">Total Exoneraciones</p>
            <p className="text-3xl font-bold text-gray-900">{exoneraciones.length}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-green-500">
            <p className="text-sm text-gray-600 mb-1">Vigentes</p>
            <p className="text-3xl font-bold text-green-600">
              {exoneraciones.filter(e => e.vigente && e.activo).length}
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-yellow-500">
            <p className="text-sm text-gray-600 mb-1">Por Vencer (30d)</p>
            <p className="text-3xl font-bold text-yellow-600">
              {exoneraciones.filter(e => e.vigente && e.activo && e.dias_para_vencer <= 30).length}
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-red-500">
            <p className="text-sm text-gray-600 mb-1">Vencidas</p>
            <p className="text-3xl font-bold text-red-600">
              {exoneraciones.filter(e => !e.vigente).length}
            </p>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Search size={16} className="inline mr-1" />
                Buscar
              </label>
              <input
                type="text"
                placeholder="Cliente, número de documento, institución..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div className="flex gap-2">
              {['todas', 'vigentes', 'vencidas'].map(filtro => (
                <button
                  key={filtro}
                  onClick={() => setFiltroVigencia(filtro)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filtroVigencia === filtro
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {filtro.charAt(0).toUpperCase() + filtro.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tabla */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <p className="text-gray-500">Cargando exoneraciones...</p>
            </div>
          ) : exoneracionesFiltradas.length === 0 ? (
            <div className="p-12 text-center">
              <Shield size={48} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No hay exoneraciones registradas</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cliente</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Documento</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Institución</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">%</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Artículos</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vencimiento</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Estado</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {exoneracionesFiltradas.map(exoneracion => {
                    const estado = getEstadoVigencia(exoneracion);
                    const Icon = estado.icono;
                    
                    return (
                      <tr key={exoneracion.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-medium text-gray-900">{exoneracion.cliente_nombre}</p>
                            <p className="text-sm text-gray-600">{exoneracion.cliente_cedula}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-mono text-sm">{exoneracion.numero_documento}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-gray-900">{exoneracion.nombre_institucion}</p>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="font-bold text-blue-600">{exoneracion.porcentaje_exoneracion}%</span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-medium">
                            {exoneracion.total_articulos} artículos
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-gray-900">
                            {new Date(exoneracion.fecha_vencimiento).toLocaleDateString('es-CR')}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${estado.color}`}>
                            <Icon size={14} />
                            {estado.estado}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => verDetalle(exoneracion)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                              title="Ver detalle"
                            >
                              <FileText size={18} />
                            </button>
                            <button
                              onClick={() => abrirModal(exoneracion)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                              title="Editar"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button
                              onClick={() => eliminarExoneracion(exoneracion.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded"
                              title="Eliminar"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal de Formulario */}
        {mostrarModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
                <h2 className="text-2xl font-bold">
                  {editando ? 'Editar Exoneración' : 'Nueva Exoneración'}
                </h2>
                <button onClick={cerrarModal} className="text-gray-500 hover:text-gray-700">
                  <X size={24} />
                </button>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  {/* Cliente */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cliente *
                    </label>
                    <select
                      value={formData.cliente_id}
                      onChange={(e) => setFormData({...formData, cliente_id: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                      disabled={editando}
                    >
                      <option value="">Seleccionar cliente...</option>
                      {clientes.map(cliente => (
                        <option key={cliente.id} value={cliente.id}>
                          {cliente.nombre} - {cliente.cedula}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Tipo de Documento */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tipo de Documento *
                    </label>
                    <select
                      value={formData.tipo_documento}
                      onChange={(e) => setFormData({...formData, tipo_documento: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                    >
                      <option value="01">01 - Exención</option>
                      <option value="02">02 - Compras autorizadas</option>
                      <option value="03">03 - Títulos de compra</option>
                      <option value="04">04 - Resolución</option>
                      <option value="05">05 - Orden de compra</option>
                      <option value="99">99 - Otros</option>
                    </select>
                  </div>

                  {/* Número de Documento */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Número de Documento *
                    </label>
                    <input
                      type="text"
                      value={formData.numero_documento}
                      onChange={(e) => setFormData({...formData, numero_documento: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="EXO-2024-001"
                      required
                    />
                  </div>

                  {/* Institución */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nombre de la Institución *
                    </label>
                    <input
                      type="text"
                      value={formData.nombre_institucion}
                      onChange={(e) => setFormData({...formData, nombre_institucion: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="Ministerio de Hacienda"
                      required
                    />
                  </div>

                  {/* Fecha de Emisión */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Fecha de Emisión *
                    </label>
                    <input
                      type="date"
                      value={formData.fecha_emision}
                      onChange={(e) => setFormData({...formData, fecha_emision: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    />
                  </div>

                  {/* Porcentaje */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Porcentaje de Exoneración (%) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={formData.porcentaje_exoneracion}
                      onChange={(e) => setFormData({...formData, porcentaje_exoneracion: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    />
                  </div>

                  {/* Fecha Inicio */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Fecha de Inicio *
                    </label>
                    <input
                      type="date"
                      value={formData.fecha_inicio}
                      onChange={(e) => setFormData({...formData, fecha_inicio: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    />
                  </div>

                  {/* Fecha Vencimiento */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Fecha de Vencimiento *
                    </label>
                    <input
                      type="date"
                      value={formData.fecha_vencimiento}
                      onChange={(e) => setFormData({...formData, fecha_vencimiento: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    />
                  </div>

                  {/* Notas */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Notas u Observaciones
                    </label>
                    <textarea
                      value={formData.notas}
                      onChange={(e) => setFormData({...formData, notas: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      rows="2"
                      placeholder="Información adicional..."
                    />
                  </div>
                </div>

                {/* Selección de Artículos */}
                <div className="border-t pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold">Artículos Exonerados *</h3>
                    <div className="flex gap-2">
                      <button
                        onClick={seleccionarTodos}
                        className="text-sm px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                      >
                        Seleccionar Todos
                      </button>
                      <button
                        onClick={deseleccionarTodos}
                        className="text-sm px-3 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                      >
                        Deseleccionar Todos
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-60 overflow-y-auto border rounded-lg p-4">
                    {articulos.map(articulo => (
                      <label
                        key={articulo.id}
                        className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={formData.articulos_seleccionados.includes(articulo.id)}
                          onChange={() => toggleArticulo(articulo.id)}
                          className="w-4 h-4"
                        />
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">{articulo.descripcion}</p>
                          <p className="text-xs text-gray-600">{articulo.codigo}</p>
                        </div>
                      </label>
                    ))}
                  </div>

                  <p className="text-sm text-gray-600 mt-2">
                    {formData.articulos_seleccionados.length} artículo(s) seleccionado(s)
                  </p>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={guardarExoneracion}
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

        {/* Modal de Detalle */}
        {mostrarModalDetalle && exoneracionSeleccionada && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h2 className="text-2xl font-bold">Detalle de Exoneración</h2>
                <button onClick={() => setMostrarModalDetalle(false)} className="text-gray-500 hover:text-gray-700">
                  <X size={24} />
                </button>
              </div>

              <div className="p-6">
                <div className="bg-blue-50 p-4 rounded-lg mb-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Cliente</p>
                      <p className="font-bold text-gray-900">{exoneracionSeleccionada.cliente_nombre}</p>
                      <p className="text-sm text-gray-600">{exoneracionSeleccionada.cliente_cedula}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Documento</p>
                      <p className="font-bold text-gray-900">{exoneracionSeleccionada.numero_documento}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Institución</p>
                      <p className="font-bold text-gray-900">{exoneracionSeleccionada.nombre_institucion}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Porcentaje</p>
                      <p className="font-bold text-blue-600 text-xl">{exoneracionSeleccionada.porcentaje_exoneracion}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Vigencia</p>
                      <p className="text-sm text-gray-900">
                        {new Date(exoneracionSeleccionada.fecha_inicio).toLocaleDateString('es-CR')} - {' '}
                        {new Date(exoneracionSeleccionada.fecha_vencimiento).toLocaleDateString('es-CR')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Estado</p>
                      <p className={`font-bold ${exoneracionSeleccionada.vigente ? 'text-green-600' : 'text-red-600'}`}>
                        {exoneracionSeleccionada.vigente ? 'VIGENTE' : 'VENCIDA'}
                      </p>
                    </div>
                  </div>
                </div>

                <h3 className="text-lg font-bold mb-4">Artículos Exonerados ({exoneracionSeleccionada.articulos?.length || 0})</h3>

                {exoneracionSeleccionada.articulos && exoneracionSeleccionada.articulos.length > 0 ? (
                  <div className="space-y-2">
                    {exoneracionSeleccionada.articulos.map((articulo) => (
                      <div key={articulo.id} className="flex items-center justify-between border rounded-lg p-3">
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{articulo.descripcion}</p>
                          <p className="text-sm text-gray-600">Código: {articulo.codigo}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600">Precio</p>
                          <p className="font-bold text-gray-900">
                            ₡{parseFloat(articulo.precio_unitario).toLocaleString('es-CR')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-8">No hay artículos registrados</p>
                )}

                {exoneracionSeleccionada.notas && (
                  <div className="mt-6">
                    <h3 className="text-lg font-bold mb-2">Notas</h3>
                    <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{exoneracionSeleccionada.notas}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}