import React, { useState, useEffect } from 'react';
import { Database, Settings, Building2, CheckCircle, AlertCircle, Loader, Save, TestTube } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function ConfiguracionSistema() {
  const [estado, setEstado] = useState(null);
  const [loading, setLoading] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [companias, setCompanias] = useState([]);
  const [companiaSeleccionada, setCompaniaSeleccionada] = useState(null);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [formData, setFormData] = useState({
    nombre_comercial: '',
    razon_social: '',
    cedula_juridica: '',
    provincia: '',
    canton: '',
    distrito: '',
    barrio: '',
    otras_senas: '',
    telefono: '',
    correo_electronico: '',
    actividad_economica: '',
    usuario_hacienda: '',
    password_hacienda: '',
    ambiente_hacienda: 'stag'
  });

  useEffect(() => {
    verificarEstado();
  }, []);

  const verificarEstado = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/config/verificar-bd`);
      const data = await response.json();
      setEstado(data);
      
      if (data.tablasCreadas) {
        cargarCompanias();
      }
    } catch (error) {
      console.error('Error:', error);
      setEstado({ conexion: false, error: error.message });
    } finally {
      setLoading(false);
    }
  };

  const cargarCompanias = async () => {
    try {
      const response = await fetch(`${API_URL}/config/companias`);
      const data = await response.json();
      if (data.success) {
        setCompanias(data.data);
        if (data.data.length > 0) {
          setCompaniaSeleccionada(data.data[0].id);
          cargarConfiguracion(data.data[0].id);
        }
      }
    } catch (error) {
      console.error('Error al cargar compañías:', error);
    }
  };

  const cargarConfiguracion = async (companiaId) => {
    try {
      const response = await fetch(`${API_URL}/config/companias/${companiaId}`);
      const data = await response.json();
      if (data.success) {
        setFormData(data.data);
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const crearEstructura = async () => {
    if (!confirm('¿Está seguro de crear la estructura de base de datos?')) return;
    
    try {
      setProcesando(true);
      const response = await fetch(`${API_URL}/config/crear-estructura`, {
        method: 'POST'
      });
      const data = await response.json();
      
      if (data.success) {
        alert('✅ Estructura creada exitosamente');
        verificarEstado();
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al crear estructura: ' + error.message);
    } finally {
      setProcesando(false);
    }
  };

  const guardarConfiguracion = async () => {
    try {
      setProcesando(true);
      
      const url = companiaSeleccionada 
        ? `${API_URL}/config/companias/${companiaSeleccionada}`
        : `${API_URL}/config/companias`;
      
      const method = companiaSeleccionada ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert('✅ Configuración guardada exitosamente');
        setModoEdicion(false);
        cargarCompanias();
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al guardar: ' + error.message);
    } finally {
      setProcesando(false);
    }
  };

  const probarHacienda = async () => {
    if (!companiaSeleccionada) {
      alert('Debe seleccionar una compañía');
      return;
    }
    
    try {
      setProcesando(true);
      const response = await fetch(`${API_URL}/config/companias/${companiaSeleccionada}/probar-hacienda`, {
        method: 'POST'
      });
      const data = await response.json();
      
      if (data.success) {
        alert('✅ Conexión exitosa con Hacienda\nAmbiente: ' + data.ambiente);
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al probar conexión: ' + error.message);
    } finally {
      setProcesando(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader className="animate-spin" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Settings size={32} className="text-blue-600" />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Configuración del Sistema</h1>
                <p className="text-gray-600">Gestión de base de datos y compañías</p>
              </div>
            </div>
          </div>
        </div>

        {/* Estado de Base de Datos */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Database size={24} className="text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">Estado de Base de Datos</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                {estado?.conexion ? (
                  <CheckCircle className="text-green-600" size={20} />
                ) : (
                  <AlertCircle className="text-red-600" size={20} />
                )}
                <span className="font-medium">Conexión</span>
              </div>
              <p className="text-sm text-gray-600">
                {estado?.conexion ? 'Conectado' : 'Sin conexión'}
              </p>
            </div>

            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                {estado?.tablasCreadas ? (
                  <CheckCircle className="text-green-600" size={20} />
                ) : (
                  <AlertCircle className="text-yellow-600" size={20} />
                )}
                <span className="font-medium">Estructura</span>
              </div>
              <p className="text-sm text-gray-600">
                {estado?.tablasCreadas ? 'Tablas creadas' : 'Sin estructura'}
              </p>
            </div>

            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Building2 className="text-blue-600" size={20} />
                <span className="font-medium">Compañías</span>
              </div>
              <p className="text-sm text-gray-600">
                {estado?.totalCompanias || 0} registradas
              </p>
            </div>
          </div>

          {!estado?.tablasCreadas && (
            <button
              onClick={crearEstructura}
              disabled={procesando || !estado?.conexion}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {procesando ? <Loader className="animate-spin" size={20} /> : <Database size={20} />}
              Crear Estructura de Base de Datos
            </button>
          )}
        </div>

        {/* Configuración de Compañía */}
        {estado?.tablasCreadas && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <Building2 size={24} className="text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900">Configuración de Compañía</h2>
              </div>
              <div className="flex gap-2">
                {!modoEdicion ? (
                  <>
                    <button
                      onClick={() => {
                        setModoEdicion(true);
                        setCompaniaSeleccionada(null);
                        setFormData({
                          nombre_comercial: '',
                          razon_social: '',
                          cedula_juridica: '',
                          provincia: '',
                          canton: '',
                          distrito: '',
                          barrio: '',
                          otras_senas: '',
                          telefono: '',
                          correo_electronico: '',
                          actividad_economica: '',
                          usuario_hacienda: '',
                          password_hacienda: '',
                          ambiente_hacienda: 'stag'
                        });
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      Nueva Compañía
                    </button>
                    <button
                      onClick={() => setModoEdicion(true)}
                      disabled={!companiaSeleccionada}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      Editar
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={guardarConfiguracion}
                      disabled={procesando}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      <Save size={16} />
                      Guardar
                    </button>
                    <button
                      onClick={() => {
                        setModoEdicion(false);
                        if (companiaSeleccionada) cargarConfiguracion(companiaSeleccionada);
                      }}
                      className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                    >
                      Cancelar
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Selector de compañía */}
            {!modoEdicion && companias.length > 0 && (
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Seleccionar Compañía
                </label>
                <select
                  value={companiaSeleccionada || ''}
                  onChange={(e) => {
                    const id = parseInt(e.target.value);
                    setCompaniaSeleccionada(id);
                    cargarConfiguracion(id);
                  }}
                  className="w-full px-4 py-2 border rounded-lg"
                >
                  {companias.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.nombre_comercial} - {c.cedula_juridica}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Formulario */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre Comercial *
                </label>
                <input
                  type="text"
                  value={formData.nombre_comercial}
                  onChange={(e) => setFormData({...formData, nombre_comercial: e.target.value})}
                  disabled={!modoEdicion}
                  className="w-full px-4 py-2 border rounded-lg disabled:bg-gray-100"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Razón Social *
                </label>
                <input
                  type="text"
                  value={formData.razon_social}
                  onChange={(e) => setFormData({...formData, razon_social: e.target.value})}
                  disabled={!modoEdicion}
                  className="w-full px-4 py-2 border rounded-lg disabled:bg-gray-100"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cédula Jurídica *
                </label>
                <input
                  type="text"
                  value={formData.cedula_juridica}
                  onChange={(e) => setFormData({...formData, cedula_juridica: e.target.value})}
                  disabled={!modoEdicion}
                  className="w-full px-4 py-2 border rounded-lg disabled:bg-gray-100"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Actividad Económica *
                </label>
                <input
                  type="text"
                  value={formData.actividad_economica}
                  onChange={(e) => setFormData({...formData, actividad_economica: e.target.value})}
                  disabled={!modoEdicion}
                  className="w-full px-4 py-2 border rounded-lg disabled:bg-gray-100"
                  placeholder="620100"
                  required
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
                  disabled={!modoEdicion}
                  className="w-full px-4 py-2 border rounded-lg disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  value={formData.correo_electronico}
                  onChange={(e) => setFormData({...formData, correo_electronico: e.target.value})}
                  disabled={!modoEdicion}
                  className="w-full px-4 py-2 border rounded-lg disabled:bg-gray-100"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Dirección Completa
                </label>
                <textarea
                  value={formData.otras_senas}
                  onChange={(e) => setFormData({...formData, otras_senas: e.target.value})}
                  disabled={!modoEdicion}
                  className="w-full px-4 py-2 border rounded-lg disabled:bg-gray-100"
                  rows="2"
                />
              </div>

              {/* Configuración Hacienda */}
              <div className="md:col-span-2 border-t pt-4 mt-4">
                <h3 className="text-lg font-semibold mb-4">Configuración Hacienda</h3>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Usuario ATV Hacienda
                </label>
                <input
                  type="text"
                  value={formData.usuario_hacienda}
                  onChange={(e) => setFormData({...formData, usuario_hacienda: e.target.value})}
                  disabled={!modoEdicion}
                  className="w-full px-4 py-2 border rounded-lg disabled:bg-gray-100"
                  placeholder="cpj-XX-XXXXXXXX"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contraseña ATV {!modoEdicion && '(encriptada)'}
                </label>
                <input
                  type="password"
                  value={formData.password_hacienda}
                  onChange={(e) => setFormData({...formData, password_hacienda: e.target.value})}
                  disabled={!modoEdicion}
                  className="w-full px-4 py-2 border rounded-lg disabled:bg-gray-100"
                  placeholder={!modoEdicion ? '••••••••' : ''}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ambiente Hacienda
                </label>
                <select
                  value={formData.ambiente_hacienda}
                  onChange={(e) => setFormData({...formData, ambiente_hacienda: e.target.value})}
                  disabled={!modoEdicion}
                  className="w-full px-4 py-2 border rounded-lg disabled:bg-gray-100"
                >
                  <option value="stag">Pruebas (Staging)</option>
                  <option value="produccion">Producción</option>
                </select>
              </div>

              {!modoEdicion && companiaSeleccionada && (
                <div className="flex items-end">
                  <button
                    onClick={probarHacienda}
                    disabled={procesando}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
                  >
                    <TestTube size={16} />
                    Probar Conexión
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}