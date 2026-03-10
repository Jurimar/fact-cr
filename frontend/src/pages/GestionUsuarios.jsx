import React, { useState, useEffect } from 'react';
import { Users, Plus, Edit2, Trash2, Search, Save, X, Key, Shield, UserCheck, UserX } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function GestionUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);
  const [companias, setCompanias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [mostrarModalPassword, setMostrarModalPassword] = useState(false);
  const [editando, setEditando] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);
  const [formData, setFormData] = useState({
    compania_id: 1,
    rol_id: '',
    nombre_completo: '',
    email: '',
    username: '',
    password: '',
    cedula: '',
    telefono: '',
    activo: true
  });
  const [passwordData, setPasswordData] = useState({
    password: '',
    confirmar: ''
  });

  const token = localStorage.getItem('token');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      await Promise.all([
        cargarUsuarios(),
        cargarRoles(),
        cargarCompanias()
      ]);
    } finally {
      setLoading(false);
    }
  };

  const cargarUsuarios = async () => {
    try {
      const response = await fetch(`${API_URL}/usuarios`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setUsuarios(data.data);
      }
    } catch (error) {
      console.error('Error al cargar usuarios:', error);
    }
  };

  const cargarRoles = async () => {
    try {
      const response = await fetch(`${API_URL}/usuarios/roles/listar`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setRoles(data.data);
      }
    } catch (error) {
      console.error('Error al cargar roles:', error);
    }
  };

  const cargarCompanias = async () => {
    try {
      const response = await fetch(`${API_URL}/config/companias`);
      const data = await response.json();
      if (data.success) {
        setCompanias(data.data);
      }
    } catch (error) {
      console.error('Error al cargar compañías:', error);
    }
  };

  const abrirModal = (usuario = null) => {
    if (usuario) {
      setFormData({
        compania_id: usuario.compania_id,
        rol_id: usuario.rol_id,
        nombre_completo: usuario.nombre_completo,
        email: usuario.email,
        username: usuario.username,
        password: '',
        cedula: usuario.cedula || '',
        telefono: usuario.telefono || '',
        activo: usuario.activo
      });
      setUsuarioSeleccionado(usuario);
      setEditando(true);
    } else {
      setFormData({
        compania_id: 1,
        rol_id: '',
        nombre_completo: '',
        email: '',
        username: '',
        password: '',
        cedula: '',
        telefono: '',
        activo: true
      });
      setUsuarioSeleccionado(null);
      setEditando(false);
    }
    setMostrarModal(true);
  };

  const cerrarModal = () => {
    setMostrarModal(false);
    setFormData({
      compania_id: 1,
      rol_id: '',
      nombre_completo: '',
      email: '',
      username: '',
      password: '',
      cedula: '',
      telefono: '',
      activo: true
    });
  };

  const guardarUsuario = async () => {
    try {
      if (!editando && !formData.password) {
        alert('La contraseña es requerida para nuevos usuarios');
        return;
      }

      const url = editando 
        ? `${API_URL}/usuarios/${usuarioSeleccionado.id}`
        : `${API_URL}/usuarios`;
      
      const method = editando ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (data.success) {
        alert(editando ? '✅ Usuario actualizado' : '✅ Usuario creado');
        cerrarModal();
        cargarUsuarios();
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al guardar: ' + error.message);
    }
  };

  const abrirModalPassword = (usuario) => {
    setUsuarioSeleccionado(usuario);
    setPasswordData({ password: '', confirmar: '' });
    setMostrarModalPassword(true);
  };

  const resetearPassword = async () => {
    try {
      if (passwordData.password !== passwordData.confirmar) {
        alert('Las contraseñas no coinciden');
        return;
      }

      if (passwordData.password.length < 6) {
        alert('La contraseña debe tener al menos 6 caracteres');
        return;
      }

      const response = await fetch(
        `${API_URL}/usuarios/${usuarioSeleccionado.id}/reset-password`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ password: passwordData.password })
        }
      );

      const data = await response.json();

      if (data.success) {
        alert('✅ Contraseña restablecida exitosamente');
        setMostrarModalPassword(false);
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al resetear contraseña');
    }
  };

  const eliminarUsuario = async (id) => {
    if (!confirm('¿Está seguro de eliminar este usuario?')) return;

    try {
      const response = await fetch(`${API_URL}/usuarios/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();

      if (data.success) {
        alert('✅ Usuario eliminado');
        cargarUsuarios();
      } else {
        alert('❌ Error: ' + data.mensaje);
      }
    } catch (error) {
      alert('❌ Error al eliminar');
    }
  };

  const usuariosFiltrados = usuarios.filter(u =>
    u.nombre_completo.toLowerCase().includes(busqueda.toLowerCase()) ||
    u.email.toLowerCase().includes(busqueda.toLowerCase()) ||
    u.username.toLowerCase().includes(busqueda.toLowerCase())
  );

  const getRolBadge = (rol) => {
    const colores = {
      'administrador': 'bg-purple-100 text-purple-800',
      'vendedor': 'bg-blue-100 text-blue-800',
      'contador': 'bg-green-100 text-green-800'
    };
    return colores[rol] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Users size={32} className="text-blue-600" />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Gestión de Usuarios</h1>
                <p className="text-gray-600">Administra los usuarios del sistema</p>
              </div>
            </div>
            <button
              onClick={() => abrirModal()}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus size={20} />
              Nuevo Usuario
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Buscar por nombre, email o usuario..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border rounded-lg"
            />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <p className="text-gray-500">Cargando usuarios...</p>
            </div>
          ) : usuariosFiltrados.length === 0 ? (
            <div className="p-12 text-center">
              <Users size={48} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No hay usuarios registrados</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usuario</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rol</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Compañía</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Estado</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Último Acceso</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {usuariosFiltrados.map(usuario => (
                    <tr key={usuario.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-gray-900">{usuario.nombre_completo}</p>
                          <p className="text-sm text-gray-600">{usuario.email}</p>
                          <p className="text-xs text-gray-500">@{usuario.username}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 text-xs rounded-full ${getRolBadge(usuario.rol_nombre)}`}>
                          <Shield className="inline mr-1" size={12} />
                          {usuario.rol_nombre}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {usuario.compania_nombre || '-'}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {usuario.activo ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                            <UserCheck size={14} />
                            Activo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-3 py-1 bg-red-100 text-red-800 text-xs rounded-full">
                            <UserX size={14} />
                            Inactivo
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {usuario.ultimo_acceso 
                          ? new Date(usuario.ultimo_acceso).toLocaleString('es-CR')
                          : 'Nunca'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => abrirModal(usuario)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                            title="Editar"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button
                            onClick={() => abrirModalPassword(usuario)}
                            className="p-2 text-orange-600 hover:bg-orange-50 rounded"
                            title="Cambiar contraseña"
                          >
                            <Key size={18} />
                          </button>
                          <button
                            onClick={() => eliminarUsuario(usuario.id)}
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

        {/* Modal de Usuario */}
        {mostrarModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
                <h2 className="text-2xl font-bold">
                  {editando ? 'Editar Usuario' : 'Nuevo Usuario'}
                </h2>
                <button onClick={cerrarModal} className="text-gray-500 hover:text-gray-700">
                  <X size={24} />
                </button>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nombre Completo *
                    </label>
                    <input
                      type="text"
                      value={formData.nombre_completo}
                      onChange={(e) => setFormData({...formData, nombre_completo: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Usuario *
                    </label>
                    <input
                      type="text"
                      value={formData.username}
                      onChange={(e) => setFormData({...formData, username: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    />
                  </div>

                  {!editando && (
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Contraseña *
                      </label>
                      <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({...formData, password: e.target.value})}
                        className="w-full px-4 py-2 border rounded-lg"
                        placeholder="Mínimo 6 caracteres"
                        required
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Rol *
                    </label>
                    <select
                      value={formData.rol_id}
                      onChange={(e) => setFormData({...formData, rol_id: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    >
                      <option value="">Seleccionar...</option>
                      {roles.map(rol => (
                        <option key={rol.id} value={rol.id}>
                          {rol.nombre} - {rol.descripcion}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Compañía
                    </label>
                    <select
                      value={formData.compania_id}
                      onChange={(e) => setFormData({...formData, compania_id: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                    >
                      {companias.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.nombre_comercial}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cédula
                    </label>
                    <input
                      type="text"
                      value={formData.cedula}
                      onChange={(e) => setFormData({...formData, cedula: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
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
                    />
                  </div>

                  {editando && (
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.activo}
                        onChange={(e) => setFormData({...formData, activo: e.target.checked})}
                        className="w-4 h-4"
                      />
                      <label className="text-sm font-medium">Usuario Activo</label>
                    </div>
                  )}
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={guardarUsuario}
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

        {/* Modal de Resetear Password */}
        {mostrarModalPassword && usuarioSeleccionado && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h2 className="text-xl font-bold">Resetear Contraseña</h2>
                <button onClick={() => setMostrarModalPassword(false)} className="text-gray-500">
                  <X size={24} />
                </button>
              </div>

              <div className="p-6">
                <p className="text-gray-600 mb-4">
                  Usuario: <strong>{usuarioSeleccionado.nombre_completo}</strong>
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nueva Contraseña *
                    </label>
                    <input
                      type="password"
                      value={passwordData.password}
                      onChange={(e) => setPasswordData({...passwordData, password: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="Mínimo 6 caracteres"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Confirmar Contraseña *
                    </label>
                    <input
                      type="password"
                      value={passwordData.confirmar}
                      onChange={(e) => setPasswordData({...passwordData, confirmar: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg"
                      placeholder="Repetir contraseña"
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={resetearPassword}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                  >
                    <Key size={20} />
                    Resetear
                  </button>
                  <button
                    onClick={() => setMostrarModalPassword(false)}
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