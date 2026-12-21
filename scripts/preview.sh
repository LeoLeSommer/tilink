#!/usr/bin/env bash
# Per-PR preview environments: one docker compose stack and one Traefik route per
# pull request, served at https://pr-<N>.preview.sauve-ton-spot.fr.
#
#   scripts/preview.sh up <pr>        build and start the PR's preview
#   scripts/preview.sh down <pr>      remove the stack, its volumes, worktree, route
#   scripts/preview.sh list           list running previews
#   scripts/preview.sh reconcile      tear down previews whose PR is no longer open
#
# reconcile is meant to run on a schedule (the Preview workflow's cron trigger).
set -euo pipefail

export PATH="/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$HOME/.local/bin:$PATH"

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCRIPT_PATH="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/$(basename "${BASH_SOURCE[0]}")"
BASE_DOMAIN="${PREVIEW_BASE_DOMAIN:-preview.sauve-ton-spot.fr}"
TRAEFIK_DYNAMIC_DIR="${PREVIEW_TRAEFIK_DIR:-/opt/traefik/dynamic}"
HOST_GATEWAY_IP="${PREVIEW_GATEWAY_IP:-172.18.0.1}"
WORKTREE_ROOT="$REPO_DIR/.worktrees"
REPO_SLUG="$(git -C "$REPO_DIR" remote get-url origin 2>/dev/null \
  | sed -E 's#^(git@github.com:|https://github.com/)##; s#\.git$##' || true)"

die() {
  echo "preview: $*" >&2
  exit 1
}

log() {
  echo "preview: $*" >&2
}

# A shell opened before the user joined the docker group, or a cron/SSH child,
# may not carry the supplementary group: re-exec under sg docker.
if ! docker info >/dev/null 2>&1; then
  if [[ -z "${PREVIEW_DOCKER_REEXEC:-}" ]] && command -v sg >/dev/null 2>&1; then
    exec sg docker -c "PREVIEW_DOCKER_REEXEC=1 $(printf '%q ' "$SCRIPT_PATH" "$@")"
  fi
  die "docker is not reachable (is this user in the docker group?)"
fi

assert_pr() {
  [[ "${1:-}" =~ ^[1-9][0-9]*$ ]] || die "PR number must be a positive integer: ${1:-}"
}

worktree_for() { echo "$WORKTREE_ROOT/preview-pr-$1"; }
project_for() { echo "tilink-pr-$1"; }
app_port() { echo $((8100 + $1)); }
db_port() { echo $((15400 + $1)); }
s3_port() { echo $((19000 + $1)); }
s3_console_port() { echo $((19100 + $1)); }
preview_url() { echo "https://pr-$1.$BASE_DOMAIN"; }
preview_media_url() { echo "https://s3-pr-$1.$BASE_DOMAIN/tilink-media"; }

write_route() {
  local pr="$1" port="$2" s3port="$3" name="preview-pr-$1" s3name="preview-pr-$1-s3"
  sudo -n tee "$TRAEFIK_DYNAMIC_DIR/$name.yml" >/dev/null <<EOF || die "cannot write $TRAEFIK_DYNAMIC_DIR/$name.yml (passwordless sudo required)"
# Managed by scripts/preview.sh; removed by \`scripts/preview.sh down $pr\`.
http:
  routers:
    $name:
      rule: "Host(\`pr-$pr.$BASE_DOMAIN\`)"
      entrypoints:
        - websecure
      service: $name
      tls:
        certresolver: letsencrypt
    $s3name:
      rule: "Host(\`s3-pr-$pr.$BASE_DOMAIN\`)"
      entrypoints:
        - websecure
      service: $s3name
      tls:
        certresolver: letsencrypt
  services:
    $name:
      loadBalancer:
        servers:
          - url: "http://$HOST_GATEWAY_IP:$port"
    $s3name:
      loadBalancer:
        servers:
          - url: "http://$HOST_GATEWAY_IP:$s3port"
EOF
}

wait_healthy() {
  local port="$1" deadline=$((SECONDS + 180))
  while (( SECONDS < deadline )); do
    if curl -fsS -m 3 "http://127.0.0.1:$port/up" >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  return 1
}

cmd_up() {
  local pr="$1"
  assert_pr "$pr"
  [[ -f "$REPO_DIR/.env" ]] || die "$REPO_DIR/.env is missing"

  local wt ov ap dp sp scp
  wt="$(worktree_for "$pr")"
  ov="$wt/.preview-compose.yml"
  if [[ -d "$wt" ]]; then
    git -C "$wt" fetch --quiet --force origin "pull/$pr/head"
    git -C "$wt" checkout --quiet --force --detach FETCH_HEAD
  else
    git -C "$REPO_DIR" fetch --quiet --force origin "pull/$pr/head"
    mkdir -p "$WORKTREE_ROOT"
    git -C "$REPO_DIR" worktree add --quiet --force --detach "$wt" FETCH_HEAD
  fi
  # compose reads ./.env from the worktree (gitignored): share the main checkout's.
  ln -sfn "$REPO_DIR/.env" "$wt/.env"

  ap="$(app_port "$pr")"
  dp="$(db_port "$pr")"
  sp="$(s3_port "$pr")"
  scp="$(s3_console_port "$pr")"
  # Older PR branches still name the shared `tilink-app:latest` image; the
  # override gives every preview its own tag even before compose.yaml lands.
  # The production build rejects hosts other than APP_URL's (TrustHosts), so
  # point APP_URL at this preview's own host.
  cat >"$ov" <<EOF
services:
  migrate:
    image: tilink-app:pr-$pr
  app:
    image: tilink-app:pr-$pr
    environment:
      APP_URL: $(preview_url "$pr")
      AWS_URL: $(preview_media_url "$pr")
      TRUSTED_PROXIES: $(HOST_GATEWAY_IP)
EOF
  (
    cd "$wt"
    export APP_PORT="$ap" DB_PORT="$dp" S3_PORT="$sp" S3_CONSOLE_PORT="$scp" IMAGE_TAG="pr-$pr"
    # Build the image once: compose lists build on both migrate and app, and
    # building both in one `up --build` races the shared cargo cache.
    docker compose -p "$(project_for "$pr")" -f compose.yaml -f .preview-compose.yml \
      --profile full build app
    docker compose -p "$(project_for "$pr")" -f compose.yaml -f .preview-compose.yml \
      --profile full up -d --no-build
  )
  if ! wait_healthy "$ap"; then
    (cd "$wt" && docker compose -p "$(project_for "$pr")" -f compose.yaml -f .preview-compose.yml --profile full logs --tail=60 app) >&2 || true
    die "preview app for PR #$pr did not answer /up on port $ap"
  fi
  write_route "$pr" "$ap" "$sp"
  echo "preview ready: $(preview_url "$pr")"
}

cmd_down() {
  local pr="$1"
  assert_pr "$pr"
  local wt ov proj
  wt="$(worktree_for "$pr")"
  ov="$wt/.preview-compose.yml"
  proj="$(project_for "$pr")"

  if [[ -d "$wt" && -f "$ov" ]]; then
    (cd "$wt" && docker compose -p "$proj" -f compose.yaml -f .preview-compose.yml --profile full down -v --remove-orphans >/dev/null 2>&1) || true
  elif [[ -d "$wt" ]]; then
    (cd "$wt" && docker compose -p "$proj" --profile full down -v --remove-orphans >/dev/null 2>&1) || true
  else
    (cd "$REPO_DIR" && docker compose -p "$proj" --profile full down -v --remove-orphans >/dev/null 2>&1) || true
  fi
  rm -f "$ov"
  sudo -n rm -f "$TRAEFIK_DYNAMIC_DIR/preview-pr-$pr.yml" || log "warning: could not remove route for pr-$pr"
  if [[ -d "$wt" ]]; then
    git -C "$REPO_DIR" worktree remove --force "$wt" >/dev/null 2>&1 || rm -rf -- "$wt"
    git -C "$REPO_DIR" worktree prune >/dev/null 2>&1 || true
  fi
  docker image rm "tilink-app:pr-$pr" >/dev/null 2>&1 || true
  echo "preview removed: pr-$pr"
}

projects() {
  docker ps -a --filter 'label=com.docker.compose.project' \
    --format '{{.Label "com.docker.compose.project"}}' \
    | grep -E '^tilink-pr-[0-9]+$' | sort -u || true
}

preview_prs() {
  local d f name
  {
    projects | sed -E 's/^tilink-pr-//'
    for d in "$WORKTREE_ROOT"/preview-pr-*; do
      [[ -d "$d" ]] || continue
      name="${d##*/}"
      [[ "$name" =~ ^preview-pr-([0-9]+)$ ]] && echo "${BASH_REMATCH[1]}"
    done
    for f in "$TRAEFIK_DYNAMIC_DIR"/preview-pr-*.yml; do
      [[ -e "$f" ]] || continue
      name="$(basename "$f" .yml)"
      [[ "$name" =~ ^preview-pr-([0-9]+)$ ]] && echo "${BASH_REMATCH[1]}"
    done
  } | grep -E '^[0-9]+$' | sort -un || true
}

cmd_list() {
  local p pr status found=0
  while read -r p; do
    [[ -n "$p" ]] || continue
    pr="${p#tilink-pr-}"
    status="$(docker ps -a --filter "label=com.docker.compose.project=$p" --format '{{.Service}}={{.Status}}' | sort | paste -sd, -)"
    printf 'pr-%s  %s  [%s]\n' "$pr" "$(preview_url "$pr")" "$status"
    found=1
  done < <(projects)
  (( found == 1 )) || echo "no preview running"
}

cmd_reconcile() {
  local pr state
  while read -r pr; do
    [[ -n "$pr" ]] || continue
    if [[ -z "$REPO_SLUG" ]]; then
      state="UNKNOWN"
    else
      state="$(gh pr view "$pr" --repo "$REPO_SLUG" --json state --jq .state 2>/dev/null || echo UNKNOWN)"
    fi
    case "$state" in
      OPEN)
        ;;
      CLOSED | MERGED)
        log "pr-$pr: PR is $state, tearing down"
        cmd_down "$pr"
        ;;
      *)
        log "pr-$pr: could not determine PR state ($state), leaving it"
        ;;
    esac
  done < <(preview_prs)
}

case "${1:-}" in
  up)
    [[ $# -eq 2 ]] || die "usage: preview.sh up <pr>"
    cmd_up "$2"
    ;;
  down)
    [[ $# -eq 2 ]] || die "usage: preview.sh down <pr>"
    cmd_down "$2"
    ;;
  list)
    cmd_list
    ;;
  reconcile)
    cmd_reconcile
    ;;
  *)
    echo "usage: preview.sh up <pr> | down <pr> | list | reconcile" >&2
    exit 2
    ;;
esac
