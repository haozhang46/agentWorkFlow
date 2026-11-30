#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGET_DIR="${ROOT_DIR}/docker/dify"
REPO_URL="${DIFY_REPO_URL:-https://github.com/langgenius/dify.git}"
REF="${DIFY_GIT_REF:-main}"

mkdir -p "${ROOT_DIR}/docker"

if [[ -d "${TARGET_DIR}/.git" ]]; then
  echo "Updating existing Dify checkout at ${TARGET_DIR}"
  git -C "${TARGET_DIR}" fetch --depth 1 origin "${REF}"
  git -C "${TARGET_DIR}" checkout "${REF}"
  git -C "${TARGET_DIR}" pull --ff-only origin "${REF}" || true
else
  echo "Cloning Dify (${REF}) into ${TARGET_DIR}"
  rm -rf "${TARGET_DIR}"
  git clone --depth 1 --branch "${REF}" "${REPO_URL}" "${TARGET_DIR}"
fi

cd "${TARGET_DIR}/docker"

if [[ ! -f .env ]]; then
  cp .env.example .env
  if command -v openssl >/dev/null 2>&1; then
    TOKEN="$(openssl rand -hex 32)"
    if grep -q '^DIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN=' .env; then
      sed -i.bak "s|^DIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN=.*|DIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN=${TOKEN}|" .env
      rm -f .env.bak
    else
      echo "DIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN=${TOKEN}" >> .env
    fi
    echo "Generated DIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN"
  fi
fi

cat <<EOF

Dify docker files are ready in docker/dify.

Next:
  1. cd docker/dify/docker
  2. Review .env (model providers are configured in the Dify UI after install)
  3. docker compose up -d
  4. Open http://localhost/install
  5. Publish a Chatflow/Agent, create an API key, copy config/workflows.example.json → config/workflows.json

EOF
