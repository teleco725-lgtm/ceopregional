#!/bin/bash
# setup.sh - Configuracion inicial para CEOP Regional
# Uso: bash setup.sh

set -e

echo "=== CEOP Regional - Configuracion inicial ==="
echo ""

# 1. Instalar dependencias
echo "[1/5] Instalando dependencias con bun..."
bun install

# 2. Configurar variables de entorno
echo "[2/5] Configurando .env..."
if [ ! -f .env ]; then
  echo "  Necesitas tu URL de Neon (PostgreSQL)."
  echo "  Obtenla en https://neon.tech (formato: postgresql://user:pass@host/db?sslmode=require)"
  read -p "  Pega aqui tu DATABASE_URL: " DB_URL
  echo "DATABASE_URL=${DB_URL}" > .env
  echo "  .env creado"
else
  echo "  .env ya existe"
fi

# 3. Generar Prisma client
echo "[3/5] Generando Prisma client..."
bun run db:generate

# 4. Crear tablas en la base de datos
echo "[4/5] Creando tablas (prisma db push)..."
bun run db:push

# 5. Sembrar datos iniciales
echo "[5/5] Sembrando datos iniciales..."
bun run dev &
SERVER_PID=$!
sleep 10
curl -s -X POST http://localhost:3000/api/seed > /dev/null 2>&1 || true
kill $SERVER_PID 2>/dev/null || true
wait $SERVER_PID 2>/dev/null || true

echo ""
echo "=== Configuracion completada ==="
echo "Para iniciar: bun run dev"
echo "Abrir: http://localhost:3000"
echo ""
echo "VeltrixIntegra - Ecosistema Digital 360"
