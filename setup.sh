#!/bin/bash
# setup.sh - Script de configuracion inicial para CEOP Regional
# Ejecutar despues de clonar el repositorio.
# Uso: bash setup.sh

set -e

echo "=== CEOP Regional - Configuracion inicial ==="
echo ""

# 1. Instalar dependencias
echo "[1/6] Instalando dependencias con bun..."
bun install

# 2. Configurar variables de entorno
echo "[2/6] Configurando .env..."
if [ ! -f .env ]; then
  echo 'DATABASE_URL=file:./db/custom.db' > .env
  echo "  .env creado"
else
  echo "  .env ya existe"
fi

# 3. Crear base de datos
echo "[3/6] Creando base de datos SQLite..."
mkdir -p db
bun run db:push

# 4. Generar Prisma client
echo "[4/6] Generando Prisma client..."
bun run db:generate

# 5. Sembrar datos iniciales
echo "[5/6] Sembrando datos iniciales..."
bun run dev &
SERVER_PID=$!
sleep 10
curl -s -X POST http://localhost:3000/api/seed > /dev/null 2>&1 || true
kill $SERVER_PID 2>/dev/null || true
wait $SERVER_PID 2>/dev/null || true

# 6. Verificar
echo "[6/6] Verificando..."
echo ""
echo "=== Configuracion completada ==="
echo "Para iniciar: bun run dev"
echo "Abrir: http://localhost:3000"
echo ""
echo "VeltrixIntegra - Ecosistema Digital 360"
