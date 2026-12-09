#!/usr/bin/env bash
# Teste de fumaca do pacote de producao.
#
# Executa o mesmo roteiro do deploy.sh numa copia descartavel:
# monta as imagens (em vez de baixar do GHCR), sobe o banco e o Garage, aplica
# as migrations, sobe a API, chama o /health e confere que a API alcancou o
# bucket do Garage. O Caddy de borda fica de fora
# (nao ha dominio nem certificado) e tudo e apagado no fim.
#
# Roda no CI, antes do merge, e tambem manualmente:
#   bash backend/deploy/smoke-test.sh
#
# Usa um projeto Compose proprio (bookmatch-smoke), um .env temporario e uma
# rede "edge" propria, entao nao toca nos containers, volumes, redes nem no
# .env de producao.
set -Eeuo pipefail

cd "$(dirname "$0")"

PROJECT=bookmatch-smoke
ENV_FILE="$(mktemp)"
# O compose.prod.yaml usa uma rede externa (a do Caddy de borda). Aqui ela e
# trocada por uma rede descartavel, criada e apagada por este script.
export EDGE_NETWORK=bookmatch-smoke-edge

compose() {
  docker compose -p "$PROJECT" --env-file "$ENV_FILE" \
    -f compose.prod.yaml -f compose.build.yaml --profile tools "$@"
}

cleanup() {
  compose down -v --remove-orphans > /dev/null 2>&1 || true
  docker network rm "$EDGE_NETWORK" > /dev/null 2>&1 || true
  rm -f "$ENV_FILE"
}
trap cleanup EXIT

on_error() {
  echo "==> Falhou. Ultimos logs da API, do banco e do Garage:" >&2
  compose logs --no-color --tail=40 api mariadb garage >&2 || true
}
trap on_error ERR

cat > "$ENV_FILE" <<EOF
IMAGE_TAG=smoke
MARIADB_DATABASE=bookmatch
MARIADB_USER=bookmatch
MARIADB_PASSWORD=smoketest-$RANDOM$RANDOM
MARIADB_ROOT_PASSWORD=smoketest-root-$RANDOM$RANDOM
TERMS_VERSION=1
CORS_ORIGINS=https://bookmatch.galpao.tech
VERIFICATION_CODE_SECRET=smoketest-$RANDOM$RANDOM-com-pelo-menos-32-caracteres
SESSION_JWT_SECRET=smoketest-session-$RANDOM$RANDOM-com-pelo-menos-32-caracteres
SESSION_COOKIE_SECURE=true
GOOGLE_CLIENT_ID=smoke.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=smoke-secret
GOOGLE_REDIRECT_URI=https://api-bookmatch.galpao.tech/api/auth/google/callback
FRONTEND_URL=https://bookmatch.galpao.tech
# A verificacao SMTP falha sem derrubar a API; o /health continua independente.
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=smoke@gmail.com
SMTP_PASSWORD=senha-de-app-do-smoke
EMAIL_FROM_NAME=BookMatch
EMAIL_FROM_ADDRESS=smoke@gmail.com
STORAGE_BUCKET=bookmatch
STORAGE_ACCESS_KEY_ID=GK$(openssl rand -hex 12)
STORAGE_SECRET_ACCESS_KEY=$(openssl rand -hex 32)
GARAGE_RPC_SECRET=$(openssl rand -hex 32)
GARAGE_ADMIN_TOKEN=$(openssl rand -hex 32)
EOF

docker network inspect "$EDGE_NETWORK" > /dev/null 2>&1 \
  || docker network create "$EDGE_NETWORK" > /dev/null

echo "==> Construindo as imagens"
compose build api migrate

echo "==> Subindo o banco e o Garage"
compose up -d --wait mariadb garage

echo "==> Aplicando as migrations"
if ! migrate_log="$(compose run --rm migrate 2>&1)"; then
  echo "$migrate_log"
  false
fi
echo "$migrate_log"
# A CLI do Prisma so avisa (nao falha) quando falta o OpenSSL, mas as
# migrations podem quebrar depois. Tratamos o aviso como erro.
if grep -q "failed to detect the libssl/openssl version" <<< "$migrate_log"; then
  echo "==> A imagem migrate esta sem OpenSSL (exigido pela CLI do Prisma)." >&2
  false
fi

echo "==> Subindo a API"
compose up -d --wait --wait-timeout 120 api

echo "==> Chamando /health"
compose exec -T api node -e "
  fetch('http://localhost:3000/health')
    .then(async (r) => { console.log(r.status, await r.text()); process.exit(r.ok ? 0 : 1); })
    .catch((e) => { console.error(e); process.exit(1); });
"

# A API so registra a conferencia do bucket no log, sem cair se ela falhar.
# Aqui a falha derruba o smoke test: chave, segredo ou bucket fora de sincronia.
echo "==> Conferindo o acesso da API ao Garage"
if ! compose logs --no-color api | grep -q "storage_startup_check_succeeded"; then
  echo "==> A API nao conseguiu acessar o bucket do Garage." >&2
  false
fi

echo "==> Smoke test concluido"
