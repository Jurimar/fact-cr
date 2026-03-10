import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import ConfiguracionSistema from './pages/ConfiguracionSistema';
import MonitorHacienda from './pages/MonitorHacienda';
import PuntoVenta from './pages/PuntoVenta';
import GestionClientes from './pages/GestionClientes';
import GestionArticulos from './pages/GestionArticulos';
import CuentasPorCobrar from './pages/CuentasPorCobrar';

function Navigation() {
  const location = useLocation();
  
  const isActive = (path) => {
    return location.pathname === path;
  };

  const linkClass = (path) => {
    return `px-4 py-2 rounded-lg transition-colors font-medium ${
      isActive(path)
        ? 'bg-blue-600 text-white'
        : 'text-gray-700 hover:text-blue-600 hover:bg-blue-50'
    }`;
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h1 className="text-xl font-bold text-gray-900">Facturación CR</h1>
          </div>
          
          <div className="flex gap-2">
            <Link to="/pos" className={linkClass('/pos')}>
              🛒 POS
            </Link>
            <Link to="/clientes" className={linkClass('/clientes')}>
              👥 Clientes
            </Link>
            <Link to="/articulos" className={linkClass('/articulos')}>
              📦 Artículos
            </Link>
            <Link to="/cuentas-por-cobrar" className={linkClass('/cuentas-por-cobrar')}>
              💰 Cuentas x Cobrar
            </Link>
            <Link to="/monitor" className={linkClass('/monitor')}>
              📊 Monitor
            </Link>
            <Link to="/" className={linkClass('/')}>
              ⚙️ Config
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        
        <Routes>
          <Route path="/" element={<ConfiguracionSistema />} />
          <Route path="/pos" element={<PuntoVenta />} />
          <Route path="/clientes" element={<GestionClientes />} />
          <Route path="/articulos" element={<GestionArticulos />} />
          <Route path="/cuentas-por-cobrar" element={<CuentasPorCobrar />} />
          <Route path="/monitor" element={<MonitorHacienda />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}