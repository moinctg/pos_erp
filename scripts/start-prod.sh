#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$SCRIPT_DIR/.."
COMPOSE_FILE="$PROJECT_ROOT/docker/docker-compose.yml"
COMPOSE_PROD_FILE="$PROJECT_ROOT/docker/docker-compose.prod.yml"
COMPOSE_PROJECT="pos_erp"

# Load .env if present
if [ -f "$PROJECT_ROOT/.env" ]; then
  set -a
  source "$PROJECT_ROOT/.env"
  set +a
fi

# Validate required vars
: "${SECRET_KEY:?SECRET_KEY is required. Set it in .env or environment}"
: "${DB_PASSWORD:=pos_erp_pass}"
: "${TAG:=latest}"

echo "Starting POS ERP in production mode (tag: $TAG)..."
docker compose \
  -f "$COMPOSE_FILE" \
  -f "$COMPOSE_PROD_FILE" \
  -p "$COMPOSE_PROJECT" \
  up -d --build

echo ""
echo "Services deployed:"
echo "  Nginx:        http://localhost:80 (or https with SSL)"
echo "  Backend API:  http://localhost:8000 (internal)"
echo "  Frontend:     http://localhost:3000 (internal)"
echo "  AI Service:   http://localhost:8001 (internal)"
echo ""
echo "Logs: docker compose -f $COMPOSE_FILE -f $COMPOSE_PROD_FILE logs -f"
