import React, { useState, useEffect } from 'react';
import { Search, X, Package } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function BusquedaArticuloModal({ isOpen, onClose, onSelect, companiaId }) {
  const [articulos, setArticulos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      cargarArticulos();
    }
  }, [isOpen, busqueda, companiaId]);

  const cargarArticulos = async () => {
    try {
      setLoading(true);
    let url = `${API_URL}/articulos?compania_id=${companiaId}`;

if (busqueda) {
  url = `${API_URL}/articulos/buscar?q=${encodeURIComponent(busqueda)}&compania_id=${companiaId}`;
}
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.success) {
        setArticulos(data.data.slice(0, 20));
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const seleccionar = (articulo) => {
    onSelect(articulo);
    onClose();
    setBusqueda('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[80vh] flex flex-col">
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Package className="text-blue-600" />
            Buscar Artículo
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
              placeholder="Buscar por descripción o código..."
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
          ) : articulos.length === 0 ? (
            <p className="text-center text-gray-500">No se encontraron artículos</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {articulos.map(articulo => (
                <button
                  key={articulo.id}
                  onClick={() => seleccionar(articulo)}
                  className="text-left p-4 border rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-colors"
                >
                  <div className="flex justify-between items-start mb-2">
                    <p className="font-bold text-gray-900">{articulo.descripcion}</p>
                    <p className="font-bold text-blue-600 ml-2">
                      ₡{parseFloat(articulo.precio_unitario).toLocaleString()}
                    </p>
                  </div>
                  <p className="text-sm text-gray-600">Código: {articulo.codigo}</p>
                  <p className="text-xs text-gray-500">CABYS: {articulo.codigo_cabys}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
