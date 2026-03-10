#!/bin/bash

echo "🚀 Iniciando despliegue..."

# Instalar dependencias
echo "📦 Instalando dependencias..."
npm ci --only=production

# Ejecutar migraciones
echo "🔄 Ejecutando migraciones..."
node scripts/initializeSystem.js

# Iniciar aplicación
echo "✅ Iniciando servidor..."
npm start