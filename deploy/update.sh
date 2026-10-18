#!/usr/bin/env bash
# Pull the latest code, rebuild the API and restart it. Run on the server from the repo root:
#   ./deploy/update.sh
set -euo pipefail
cd "$(dirname "$0")/.."

git pull --ff-only
pnpm install --frozen-lockfile --filter api...
pnpm --filter @movie-recs/shared build
pnpm --filter api build
sudo systemctl restart movie-api

sleep 2
curl -fsS http://127.0.0.1:4000/health && echo
