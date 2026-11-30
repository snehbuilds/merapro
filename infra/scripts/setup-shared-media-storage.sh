#!/usr/bin/env bash
# Configure and verify the shared media bind mount used by the Coolify API and worker.
# Run this on the Docker/Coolify host, not inside an application container.
set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  sudo infra/scripts/setup-shared-media-storage.sh prepare [media-directory]
  sudo infra/scripts/setup-shared-media-storage.sh copy-from-api <api-container> [media-directory]
  sudo infra/scripts/setup-shared-media-storage.sh verify <api-container> <worker-container> [media-directory]

Commands:
  prepare        Create the persistent host directory with the ownership required by Mera.
  copy-from-api  Copy existing API media into the persistent directory without overwriting
                 files already there. Stop publishing (and preferably the API) first.
  verify         Require both deployed containers to bind-mount the same host directory at
                 /var/lib/sparlby/media. Exits non-zero on a mismatch.

The default media directory is /data/coolify/sparlby/media. After prepare/copy, configure
the same value as SPARLBY_MEDIA_HOST_PATH for both Coolify
resources, then redeploy API and worker before running verify.
EOF
}

die() {
  echo "error: $*" >&2
  exit 1
}

require_root() {
  [[ ${EUID} -eq 0 ]] || die "run this command with sudo on the Docker host"
}

require_docker() {
  command -v docker >/dev/null 2>&1 || die "docker is not installed or not on PATH"
}

mount_source() {
  local container=$1
  docker inspect --format '{{range .Mounts}}{{if eq .Destination "/var/lib/sparlby/media"}}{{.Source}}{{end}}{{end}}{{range .Mounts}}{{if eq .Destination "/var/lib/mera/media"}}{{.Source}}{{end}}{{end}}' "$container"
}

command=${1:-}
case "$command" in
  prepare)
    require_root
    media_dir=${2:-/data/coolify/sparlby/media}
    [[ $# -le 2 ]] || { usage; exit 2; }
    install -d -o 10001 -g 999 -m 0750 "$media_dir"
    echo "Prepared $media_dir"
    echo "Set SPARLBY_MEDIA_HOST_PATH=$media_dir on BOTH the API and worker Coolify resources."
    ;;
  copy-from-api)
    require_root
    require_docker
    api_container=${2:-}
    media_dir=${3:-/data/coolify/sparlby/media}
    [[ -n "$api_container" && $# -le 3 ]] || { usage; exit 2; }
    install -d -o 10001 -g 999 -m 0750 "$media_dir"
    source_dir=$(mount_source "$api_container")
    [[ -n "$source_dir" ]] || die "$api_container has no Sparlby media mount"
    [[ "$source_dir" != "$media_dir" ]] || die "API already mounts $media_dir; nothing to copy"
    [[ -d "$source_dir" ]] || die "API media source is not accessible on this host: $source_dir"
    echo "Copying existing API media from $source_dir to $media_dir (existing destination files are kept)."
    cp -an "$source_dir"/. "$media_dir"/
    chown -R 10001:999 "$media_dir"
    echo "Copy complete. Configure the shared mount on both resources, redeploy, then run verify."
    ;;
  verify)
    require_root
    require_docker
    api_container=${2:-}
    worker_container=${3:-}
    media_dir=${4:-/data/coolify/sparlby/media}
    [[ -n "$api_container" && -n "$worker_container" && $# -le 4 ]] || { usage; exit 2; }
    api_source=$(mount_source "$api_container")
    worker_source=$(mount_source "$worker_container")
    [[ "$api_source" == "$media_dir" ]] || die "API mounts '${api_source:-nothing}', expected '$media_dir'"
    [[ "$worker_source" == "$media_dir" ]] || die "worker mounts '${worker_source:-nothing}', expected '$media_dir'"
    echo "Verified: API and worker both mount $media_dir at /var/lib/sparlby/media."
    ;;
  -h|--help|help|"")
    usage
    ;;
  *)
    usage >&2
    exit 2
    ;;
esac
