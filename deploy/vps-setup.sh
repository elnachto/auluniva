#!/usr/bin/env bash
set -Eeuo pipefail

if [ "${EUID}" -ne 0 ] || [ "$#" -lt 1 ]; then
  printf '%s\n' 'Uso: sudo bash deploy/vps-setup.sh URL_REPOSITORIO [DIRECTORIO_DESTINO]'
  exit 1
fi

source /etc/os-release
if [ "$ID" != ubuntu ]; then
  printf '%s\n' 'Este script requiere Ubuntu.' >&2
  exit 1
fi

repository_url=$1
deployment_dir=${2:-/opt/auluniva}
apt-get update
apt-get install -y ca-certificates curl git openssl

if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  printf 'deb [arch=%s signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu %s stable\n' "$(dpkg --print-architecture)" "${UBUNTU_CODENAME:-$VERSION_CODENAME}" > /etc/apt/sources.list.d/docker.list
  apt-get update
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

if [ ! -e "$deployment_dir" ]; then
  git clone -- "$repository_url" "$deployment_dir"
elif [ ! -d "$deployment_dir/.git" ]; then
  printf '%s\n' 'El destino existe y no es un clon Git. No se sobrescribe.' >&2
  exit 1
fi

cd "$deployment_dir"
if [ ! -f compose.vps.yaml ] || [ ! -f compose.prod.yaml ]; then
  printf '%s\n' 'El clon no contiene la configuración de despliegue requerida.' >&2
  exit 1
fi

umask 077
if [ ! -e .env.production ]; then
  owner_password=$(openssl rand -hex 32)
  app_password=$(openssl rand -hex 32)
  cat > .env.production <<ENV
POSTGRES_DB=auluniva_demo
POSTGRES_USER=auluniva_owner
POSTGRES_PASSWORD=$owner_password
AULUNIVA_APP_PASSWORD=$app_password
NODE_ENV=production
WEB_BIND_HOST=127.0.0.1
WEB_PORT=3000
WEB_ORIGIN=https://auluniva.org
SWAGGER_ENABLED=false
SETUP_TOKEN=
ENV
fi
chmod 600 .env.production

compose=(docker compose -f compose.prod.yaml -f compose.vps.yaml --env-file .env.production)
"${compose[@]}" config --quiet
database_name=$("${compose[@]}" config --environment | sed -n 's/^POSTGRES_DB=//p')
if [ "$database_name" != auluniva_demo ]; then
  printf '%s\n' 'La demo pública requiere POSTGRES_DB=auluniva_demo. Corrige el entorno; no se iniciaron servicios ni migraciones.' >&2
  exit 1
fi
"${compose[@]}" up --build -d --wait
"${compose[@]}" run --rm migrate node apps/api/scripts/seed-demo.mjs
printf '%s\n' 'Servicios preparados. Verifica DNS, HTTPS y acceso en https://auluniva.org antes de anunciar la demo.'
