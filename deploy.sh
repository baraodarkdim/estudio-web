#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# deploy.sh — Script de deploy para Hostinger VPS
# Execute este script NO SEU VPS após clonar o repositório pela primeira vez,
# ou sempre que quiser atualizar o site com as últimas alterações.
#
# Uso:
#   chmod +x deploy.sh
#   ./deploy.sh
# ─────────────────────────────────────────────────────────────────────────────

set -e  # Para imediatamente se qualquer comando falhar

APP_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_NAME="estudio-web"

echo ""
echo "══════════════════════════════════════════"
echo "  Deploy — E Studio"
echo "══════════════════════════════════════════"
echo ""

# ── 1. Atualizar código ───────────────────────────────────────────────────────
echo "▶ Atualizando código..."
cd "$APP_DIR"
git pull origin main

# ── 2. Instalar dependências ──────────────────────────────────────────────────
echo "▶ Instalando dependências..."
npm install --omit=dev

# ── 3. Garantir que o arquivo .env existe ────────────────────────────────────
if [ ! -f "$APP_DIR/.env" ]; then
  echo "▶ Criando .env a partir do .env.example..."
  cp "$APP_DIR/.env.example" "$APP_DIR/.env"
  echo ""
  echo "  ⚠️  ATENÇÃO: edite o arquivo .env e defina suas variáveis!"
  echo "  nano $APP_DIR/.env"
  echo ""
fi

# ── 4. Garantir que a pasta de uploads existe ────────────────────────────────
mkdir -p "$APP_DIR/public/uploads"

# ── 5. Iniciar / Reiniciar com PM2 ───────────────────────────────────────────
echo "▶ Iniciando aplicação com PM2..."
if pm2 list | grep -q "$APP_NAME"; then
  pm2 reload "$APP_NAME"
else
  pm2 start "$APP_DIR/ecosystem.config.js"
fi

pm2 save

echo ""
echo "══════════════════════════════════════════"
echo "  ✅  Deploy concluído!"
echo "══════════════════════════════════════════"
echo ""
pm2 status "$APP_NAME"
echo ""
