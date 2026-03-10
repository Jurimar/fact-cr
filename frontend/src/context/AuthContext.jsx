import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem('token'));

  useEffect(() => {
    if (token) {
      verificarSesion();
    } else {
      setLoading(false);
    }
  }, [token]);

  const verificarSesion = async () => {
    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUsuario(data.data);
      } else {
        logout();
      }
    } catch (error) {
      console.error('Error al verificar sesión:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password) => {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (data.success) {
        localStorage.setItem('token', data.data.token);
        setToken(data.data.token);
        setUsuario(data.data.usuario);
        return { success: true };
      } else {
        return { success: false, mensaje: data.mensaje };
      }
    } catch (error) {
      console.error('Error al conectar con el servidor:', error);
      return { success: false, mensaje: 'Error al conectar con el servidor' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUsuario(null);
  };

  const cambiarPassword = async (passwordActual, passwordNuevo) => {
    try {
      const response = await fetch(`${API_URL}/auth/cambiar-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ passwordActual, passwordNuevo })
      });

      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, mensaje: 'Error al cambiar contraseña' };
    }
  };

  const tienePermiso = (permiso) => {
    if (!usuario || !usuario.permisos) return false;
    if (usuario.rol === 'administrador') return true;
    return usuario.permisos[permiso] === true;
  };

  const value = {
    usuario,
    loading,
    token,
    login,
    logout,
    cambiarPassword,
    tienePermiso,
    estaAutenticado: !!usuario,
    esAdmin: usuario?.rol === 'administrador'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}