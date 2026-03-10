# 🚀 Guía de Despliegue en Producción

## Requisitos Previos
- Node.js 18+ instalado
- PostgreSQL 14+ instalado
- Variables de entorno configuradas

## Pasos de Despliegue

### 1. Clonar repositorio
```bash
git clone [tu-repo]
cd facturacion_cr/backend
```

### 2. Configurar variables de entorno
```bash
cp .env.example .env
nano .env  # Editar con valores de producción
```

### 3. Instalar dependencias
```bash
npm ci --only=production
```

### 4. Ejecutar migraciones
```bash
npm run migrate
```

### 5. Iniciar servidor
```bash
npm start
```

## Credenciales por Defecto

El sistema crea automáticamente un usuario administrador:
- **Usuario:** admin
- **Contraseña:** Ver variable `ADMIN_DEFAULT_PASSWORD` en `.env`

⚠️ **IMPORTANTE:** Cambia esta contraseña inmediatamente después del primer login.

## Verificación

1. Accede a `http://tu-servidor:3001/health`
2. Deberías ver: `{"status":"ok","timestamp":"..."}`

## Troubleshooting

Si el usuario admin no se crea automáticamente:
```bash
node scripts/initializeSystem.js
```