#!/usr/bin/env bash
set -euo pipefail

COMPOSE_FILE="../docker/docker-compose.yml"
COMPOSE_PROJECT="pos_erp"

echo "Starting POS ERP in development mode..."
docker compose -f "$COMPOSE_FILE" -p "$COMPOSE_PROJECT" up -d postgres redis rabbitmq minio

echo "Waiting for PostgreSQL..."
until docker compose -f "$COMPOSE_FILE" -p "$COMPOSE_PROJECT" exec -T postgres pg_isready -U pos_erp_user -d pos_erp 2>/dev/null; do
  sleep 1
done
echo "PostgreSQL ready."

echo "Starting dev servers..."
# Backend
(cd ../backend-api && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000) &
# AI Service
(cd ../ai-service && uvicorn app.main:app --reload --host 0.0.0.0 --port 8001) &
# Frontend
(cd ../frontend-admin && npm run dev) &

echo ""
echo "Services running:"
echo "  Backend API:  http://localhost:8000/docs"
echo "  AI Service:   http://localhost:8001/docs"
echo "  Frontend:     http://localhost:3000"
echo "  MinIO:        http://localhost:9001"
echo "  RabbitMQ:     http://localhost:15672"
echo ""
echo "Press Ctrl+C to stop all services."

trap 'kill 0' EXIT
wait
