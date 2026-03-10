import React from 'react';
import { Building2 } from 'lucide-react';
import { useCompania } from '../context/CompaniaContext';

export default function SelectorCompania() {
  const { companiaId, setCompaniaId, companias } = useCompania();

  if (companias.length <= 1) return null;

  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-200 rounded-lg">
      <Building2 size={20} className="text-blue-600" />
      <select
        value={companiaId}
        onChange={(e) => setCompaniaId(parseInt(e.target.value))}
        className="bg-transparent border-none outline-none font-medium text-gray-900 cursor-pointer"
      >
        {companias.map(comp => (
          <option key={comp.id} value={comp.id}>
            {comp.nombre_comercial}
          </option>
        ))}
      </select>
    </div>
  );
}
