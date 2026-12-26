#!/usr/bin/env bash
set -e
ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "🐳 Vérification Docker (PostgreSQL, Redis, MinIO)..."
docker compose -f "$ROOT_DIR/docker-compose.yml" up -d

echo "⚙️ Compilation & démarrage des 5 microservices NestJS + API Gateway..."
cd "$ROOT_DIR/backend"
npm run build
node -r dotenv/config dist/apps/ms-auth/apps/ms-auth/src/main.js &
node -r dotenv/config dist/apps/ms-catalogue/apps/ms-catalogue/src/main.js &
node -r dotenv/config dist/apps/ms-inscription/apps/ms-inscription/src/main.js &
node -r dotenv/config dist/apps/ms-scolarite/apps/ms-scolarite/src/main.js &
node -r dotenv/config dist/apps/ms-pedagogie/apps/ms-pedagogie/src/main.js &
node -r dotenv/config dist/apps/api-gateway/apps/api-gateway/src/main.js &

echo "🌐 Démarrage du Frontend Web Next.js (http://localhost:3005)..."
cd "$ROOT_DIR/frontend-web"
npm run dev &

echo ""
echo "✅ Tout est démarré !"
echo "   • Frontend Web : http://localhost:3005"
echo "   • Swagger API  : http://localhost:4000/api/docs"
echo "   • Console MinIO: http://localhost:9001"
wait
