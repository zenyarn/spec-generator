#!/bin/bash
set -Eeuo pipefail


PORT="${PORT:-5000}"
COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"
DEPLOY_RUN_PORT="${DEPLOY_RUN_PORT:-$PORT}"


cd "${COZE_WORKSPACE_PATH}"

is_port_listening() {
    local port="$1"
    if command -v lsof >/dev/null 2>&1; then
      lsof -tiTCP:"${port}" -sTCP:LISTEN >/dev/null 2>&1
      return
    fi

    ss -H -lnt 2>/dev/null | awk -v port="${port}" '$4 ~ ":"port"$"' | grep -q .
}

resolve_dev_port() {
    local candidate="${PORT}"

    while is_port_listening "${candidate}"; do
      echo "Port ${candidate} is in use, trying $((candidate + 1))..."
      candidate=$((candidate + 1))
    done

    PORT="${candidate}"
    DEPLOY_RUN_PORT="${candidate}"
}

echo "Resolving dev port from ${PORT}..."
resolve_dev_port
echo "Starting HTTP service on port ${PORT} for dev..."

PORT=$PORT npx tsx watch src/server.ts
