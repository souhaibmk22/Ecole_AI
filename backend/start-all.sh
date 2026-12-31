#!/bin/sh
set -e

echo "Starting Ecole_AI microservices (Option 1 — single container)..."

# Pousse le schéma Prisma si RUN_DB_PUSH=true (utile au 1er déploiement Neon)
if [ "$RUN_DB_PUSH" = "true" ]; then
  echo "Running prisma db push..."
  npx prisma db push --skip-generate || true
fi

# Lance les 5 microservices TCP en arrière-plan
node dist/apps/ms-auth/apps/ms-auth/src/main.js &
node dist/apps/ms-catalogue/apps/ms-catalogue/src/main.js &
node dist/apps/ms-inscription/apps/ms-inscription/src/main.js &
node dist/apps/ms-scolarite/apps/ms-scolarite/src/main.js &
node dist/apps/ms-pedagogie/apps/ms-pedagogie/src/main.js &

# Attend que les microservices TCP ouvrent leurs ports
sleep 3

# Lance l'API Gateway en premier plan (écoute sur $PORT / 0.0.0.0)
exec node dist/apps/api-gateway/apps/api-gateway/src/main.js
