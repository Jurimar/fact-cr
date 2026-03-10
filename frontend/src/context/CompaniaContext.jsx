import React, { createContext, useContext, useState, useEffect } from 'react';

const CompaniaContext = createContext();

export function useCompania() {
  const context = useContext(CompaniaContext);
  if (!context) {
    throw new Error('useCompania debe usarse dentro de CompaniaProvider');
  }
  return context;
}

export function CompaniaProvider({ children }) {
  const [companiaId, setCompaniaId] = useState(() => {
    return parseInt(localStorage.getItem('companiaId')) || 1;
  });
  
  const [companias, setCompanias] = useState([]);

  useEffect(() => {
    cargarCompanias();
  }, []);

  useEffect(() => {
    localStorage.setItem('companiaId', companiaId);
  }, [companiaId]);

  const cargarCompanias = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/config/companias');
      const data = await response.json();
      if (data.success) {
        setCompanias(data.data);
      }
    } catch (error) {
      console.error('Error al cargar compañías:', error);
    }
  };

  return (
    <CompaniaContext.Provider value={{ companiaId, setCompaniaId, companias, cargarCompanias }}>
      {children}
    </CompaniaContext.Provider>
  );
}
