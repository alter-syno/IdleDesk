#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../../client"

bun install --frozen-lockfile
bunx prisma generate
bunx prisma validate
bun run format:check
bun run lint
bun run typecheck
bun run test
bun run build

if [ "${RUN_E2E:-0}" = "1" ]; then
  bun run test:e2e
fi
