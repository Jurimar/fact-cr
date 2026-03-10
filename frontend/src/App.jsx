import { BrowserRouter, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CompaniaProvider } from './context/CompaniaContext';
import ConfiguracionSistema from './pages/ConfiguracionSistema';
import MonitorHacienda from './pages/MonitorHacienda';
import PuntoVenta from './pages/PuntoVenta';
import GestionClientes from './pages/GestionClientes';
import GestionArticulos from './pages/GestionArticulos';
import GestionUsuarios from './pages/GestionUsuarios';
import CuentasPorCobrar from './pages/CuentasPorCobrar';
import ReporteFacturas from './pages/ReporteFacturas';
import Login from './pages/Login';
import SelectorCompania from './components/SelectorCompania';
import { useCompania } from './context/CompaniaContext';
import GestionExoneraciones from './pages/GestionExoneraciones';

// Componente para rutas protegidas
function RutaProtegida({ children, permisoRequerido }) {
  const { estaAutenticado, loading, tienePermiso } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!estaAutenticado) {
    return <Navigate to="/login" replace />;
  }

  if (permisoRequerido && !tienePermiso(permisoRequerido)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Acceso Denegado</h2>
          <p className="text-gray-600">No tienes permisos para acceder a esta sección</p>
        </div>
      </div>
    );
  }

  return children;
}

function Navigation() {
  const location = useLocation();
  const { companias } = useCompania();
  const { usuario, logout, tienePermiso } = useAuth();
  
  const isActive = (path) => location.pathname === path;

  const linkClass = (path) => {
    const baseClasses = 'px-4 py-2 rounded-lg transition-colors font-medium text-sm';
    const activeClasses = 'bg-blue-600 text-white';
    const inactiveClasses = 'text-gray-700 hover:text-blue-600 hover:bg-blue-50';
    
    return `${baseClasses} ${isActive(path) ? activeClasses : inactiveClasses}`;
  };

  const handleLogout = () => {
    if (confirm('¿Estás seguro de cerrar sesión?')) {
      logout();
    }
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <h1 className="text-xl font-bold text-gray-900">Dominex POS</h1>
            </div>
            
            {companias.length > 0 && <SelectorCompania />}
          </div>
          
          <div className="flex items-center gap-2">
            {tienePermiso('pos') && (
              <Link to="/pos" className={linkClass('/pos')}>
                🛒 POS
              </Link>
            )}
            {tienePermiso('clientes') && (
              <Link to="/clientes" className={linkClass('/clientes')}>
                👥 Clientes
              </Link>
            )}
            {tienePermiso('articulos') && (
              <Link to="/articulos" className={linkClass('/articulos')}>
                📦 Artículos
              </Link>
            )}
            {tienePermiso('cuentas_cobrar') && (
              <Link to="/cuentas-por-cobrar" className={linkClass('/cuentas-por-cobrar')}>
                💰 CxC
              </Link>
            )}
            {tienePermiso('reportes') && (
              <Link to="/reportes" className={linkClass('/reportes')}>
                📄 Reportes
              </Link>
            )}
            {tienePermiso('monitor') && (
              <Link to="/monitor" className={linkClass('/monitor')}>
                📊 Monitor
              </Link>
            )}
            {tienePermiso('usuarios') && (
              <Link to="/usuarios" className={linkClass('/usuarios')}>
                👤 Usuarios
              </Link>
            )}
            {tienePermiso('config') && (
              <Link to="/" className={linkClass('/')}>
                ⚙️ Config
              </Link>
            )}
            {tienePermiso('config') && (
  <Link to="/exoneraciones" className={linkClass('/exoneraciones')}>
    🛡️ Exoneraciones
  </Link>
)}
            {/* Menú de usuario */}
            <div className="ml-4 pl-4 border-l flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{usuario?.nombre_completo}</p>
                <p className="text-xs text-gray-500">{usuario?.rol}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Cerrar Sesión"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

function AppContent() {
  const { estaAutenticado, loading, login } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  // Si no está autenticado y no está en /login, redirigir
  if (!estaAutenticado && location.pathname !== '/login') {
    return <Navigate to="/login" replace />;
  }

  // Si está autenticado y está en /login, redirigir a POS
  if (estaAutenticado && location.pathname === '/login') {
    return <Navigate to="/pos" replace />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {estaAutenticado && <Navigation />}
      
      <Routes>
        <Route path="/login" element={<Login onLogin={login} />} />
        
        <Route path="/pos" element={
          <RutaProtegida permisoRequerido="pos">
            <PuntoVenta />
          </RutaProtegida>
        } />
        
        <Route path="/clientes" element={
          <RutaProtegida permisoRequerido="clientes">
            <GestionClientes />
          </RutaProtegida>
        } />
        
        <Route path="/articulos" element={
          <RutaProtegida permisoRequerido="articulos">
            <GestionArticulos />
          </RutaProtegida>
        } />
        
        <Route path="/cuentas-por-cobrar" element={
          <RutaProtegida permisoRequerido="cuentas_cobrar">
            <CuentasPorCobrar />
          </RutaProtegida>
        } />
        
        <Route path="/reportes" element={
          <RutaProtegida permisoRequerido="reportes">
            <ReporteFacturas />
          </RutaProtegida>
        } />
        
        <Route path="/monitor" element={
          <RutaProtegida permisoRequerido="monitor">
            <MonitorHacienda />
          </RutaProtegida>
        } />
        
        <Route path="/usuarios" element={
          <RutaProtegida permisoRequerido="usuarios">
            <GestionUsuarios />
          </RutaProtegida>
        } />
        
        <Route path="/" element={
          <RutaProtegida permisoRequerido="config">
            <ConfiguracionSistema />
          </RutaProtegida>
        } />
        <Route path="/exoneraciones" element={
  <RutaProtegida permisoRequerido="config">
    <GestionExoneraciones />
  </RutaProtegida>
} />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <CompaniaProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </CompaniaProvider>
    </BrowserRouter>
  );
}

export default App;