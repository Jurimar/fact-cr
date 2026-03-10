import React, { useState, useEffect } from 'react';
import { Search, X, User } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function BusquedaClienteModal({ isOpen, onClose, onSelect, companiaId }) {
  const [clientes, setClientes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      cargarClientes();
    }
  }, [isOpen, busqueda, companiaId]);

  const cargarClientes = async () => {
  try {
    setLoading(true);
    let url = `${API_URL}/clientes?compania_id=${companiaId}`;
    
    if (busqueda) {
      url = `${API_URL}/clientes/buscar?q=${encodeURIComponent(busqueda)}&compania_id=${companiaId}`;
    }
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.success) {
      setClientes(data.data.slice(0, 20));
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    setLoading(false);
  }
};

  const seleccionar = (cliente) => {
    onSelect(cliente);
    onClose();
    setBusqueda('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[80vh] flex flex-col">
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <User className="text-blue-600" />
            Buscar Cliente
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Buscar por nombre o cédula..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border rounded-lg text-lg"
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <p className="text-center text-gray-500">Buscando...</p>
          ) : clientes.length === 0 ? (
            <p className="text-center text-gray-500">No se encontraron clientes</p>
          ) : (
            <div className="space-y-2">
              {clientes.map(cliente => (
                <button
                  key={cliente.id}
                  onClick={() => seleccionar(cliente)}
                  className="w-full text-left p-4 border rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-colors"
                >
                  <p className="font-bold text-lg text-gray-900">{cliente.nombre}</p>
                  <p className="text-gray-600">{cliente.cedula}</p>
                  {cliente.correo && <p className="text-sm text-gray-500">{cliente.correo}</p>}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
