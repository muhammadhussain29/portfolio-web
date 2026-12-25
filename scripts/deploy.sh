#!/usr/bin/env bash
#
# Builds and activates one commit of the portfolio on the server.
#
#   deploy.sh [commit]             deploy a commit of main (default: the latest)
#   deploy.sh --rollback [name]    go back to the previous release, or to a named one
#   deploy.sh --list               list the releases
#
# Runs on the server, from a copy placed in the deployment directory:
#
#   deploy.sh, deploy.conf    this script and its settings
#   shared/.env.local         production settings; never written to by this script
#   repo.git/                 mirror of the GitHub repository
#   releases/<time>-<commit>/ one complete build each
#   current -> releases/...   the release being served
#
# A new release is built next to the running one, so a failed install or build
# leaves the site untouched. If the new release doesn't become healthy after the
# restart, the previous one is put back.
#
# deploy.conf is a small shell file:
#
#   RESTART_COMMAND="..."                  required; restarts the site's process
#   HEALTH_URL="http://127.0.0.1:PORT"     required; the app itself, not the proxy
#   KEEP_RELEASES=5                        optional
#   PATH="/path/to/node/bin:$PATH"         optional, if SSH sessions don't find Node.js

set -Eeuo pipefail
umask 027

readonly REPO_URL="https://github.com/muhammadhussain29/portfolio-web.git"
readonly BRANCH="main"
readonly MIN_NODE_MAJOR=22
readonly HEALTH_ATTEMPTS=30

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
readonly ROOT
readonly REPO="$ROOT/repo.git" RELEASES="$ROOT/releases" CURRENT="$ROOT/current" ENV_FILE="$ROOT/shared/.env.local"

RESTART_COMMAND=""
HEALTH_URL=""
KEEP_RELEASES=5
building=""

log() { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$*"; }
fail() {
  printf '[%s] FAILED: %s\n' "$(date '+%H:%M:%S')" "$*" >&2
  exit 1
}

# Removes a half-built release. Finished releases are never touched here.
cleanup() {
  local status=$?
  if [[ -n "$building" && -d "$building" ]]; then rm -rf -- "$building"; fi
  if ((status != 0)); then log "Nothing further was changed. Exit code $status."; fi
}
trap cleanup EXIT

current_release() { if [[ -L "$CURRENT" ]]; then basename "$(readlink "$CURRENT")"; fi; }
release_commit() { cat "$RELEASES/$1/public/version.txt"; }

# Swaps the link in one step, so there is never a moment without a release.
point_to() {
  ln -sfn "releases/$1" "$CURRENT.next"
  mv -Tf "$CURRENT.next" "$CURRENT"
}

# The lock (9) is closed here, or a process manager started by the command would keep it.
restart() { (cd "$ROOT" && bash -c "$RESTART_COMMAND") 9>&-; }

# Healthy means the home page answers and the process serves this exact commit.
healthy() {
  local commit="$1" served attempt
  for ((attempt = 1; attempt <= HEALTH_ATTEMPTS; attempt++)); do
    served="$(curl -fsS --max-time 5 "$HEALTH_URL/version.txt" 2>/dev/null || true)"
    if [[ "$served" == "$commit" ]] && curl -fsS --max-time 10 -o /dev/null "$HEALTH_URL/" 2>/dev/null; then return 0; fi
    sleep 2
  done
  return 1
}

# Activates a finished release and returns to the previous one if it isn't healthy.
activate() {
  local release="$1" previous
  previous="$(current_release)"
  point_to "$release"
  log "Restarting with $release"
  if restart && healthy "$(release_commit "$release")"; then
    if [[ -n "$previous" && "$previous" != "$release" ]]; then printf '%s\n' "$previous" >"$ROOT/previous"; fi
    log "Healthy: $release is live"
    return 0
  fi
  if [[ -z "$previous" || "$previous" == "$release" ]]; then fail "$release is not healthy and there is no other release to return to"; fi
  log "$release is not healthy. Returning to $previous"
  point_to "$previous"
  if restart && healthy "$(release_commit "$previous")"; then fail "$release was rejected. $previous is live again"; fi
  fail "$release was rejected and $previous did not come back either. Check the process now"
}

prune() {
  local current previous name
  current="$(current_release)"
  previous="$(cat "$ROOT/previous" 2>/dev/null || true)"
  while IFS= read -r name; do
    if [[ "$name" == "$current" || "$name" == "$previous" ]]; then continue; fi
    log "Removing old release $name"
    rm -rf -- "${RELEASES:?}/$name"
  done < <(find "$RELEASES" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -r | tail -n "+$((KEEP_RELEASES + 1))")
}

check_setup() {
  local tool node_major
  [[ -f "$ROOT/deploy.conf" ]] || fail "deploy.conf is missing in $ROOT"
  # shellcheck source=/dev/null
  source "$ROOT/deploy.conf"
  export PATH
  [[ -n "$RESTART_COMMAND" && -n "$HEALTH_URL" ]] || fail "deploy.conf must set RESTART_COMMAND and HEALTH_URL"
  [[ "$KEEP_RELEASES" =~ ^[1-9][0-9]*$ ]] || fail "KEEP_RELEASES must be a positive number"
  HEALTH_URL="${HEALTH_URL%/}"
  for tool in git node pnpm curl flock tar; do
    command -v "$tool" >/dev/null || fail "$tool was not found on PATH"
  done
  node_major="$(node -p 'process.versions.node.split(".")[0]')"
  ((node_major >= MIN_NODE_MAJOR)) || fail "Node.js $MIN_NODE_MAJOR or newer is needed, found $(node -v)"
  [[ -r "$ENV_FILE" ]] || fail "$ENV_FILE is missing"
  grep -qE '^NEXT_PUBLIC_SITE_URL=.+' "$ENV_FILE" || fail "NEXT_PUBLIC_SITE_URL is not set in $ENV_FILE"
  grep -qE '^NEXT_PUBLIC_GOATCOUNTER_URL=.+' "$ENV_FILE" || log "Note: NEXT_PUBLIC_GOATCOUNTER_URL is not set, so visits won't be counted"
  mkdir -p "$RELEASES"
}

fetch() {
  if [[ ! -d "$REPO" ]]; then git clone --quiet --bare "$REPO_URL" "$REPO"; fi
  [[ "$(git -C "$REPO" config --get remote.origin.url)" == "$REPO_URL" ]] || fail "$REPO does not belong to $REPO_URL"
  git -C "$REPO" fetch --quiet origin "+refs/heads/$BRANCH:refs/heads/$BRANCH"
}

deploy() {
  local commit="$1" live release wanted found
  fetch
  if [[ -z "$commit" ]]; then commit="$(git -C "$REPO" rev-parse "refs/heads/$BRANCH")"; fi
  [[ "$commit" =~ ^[0-9a-f]{40}$ ]] || fail "Expected a full commit hash"
  git -C "$REPO" merge-base --is-ancestor "$commit" "refs/heads/$BRANCH" 2>/dev/null || fail "$commit is not on $BRANCH"

  live="$(current_release)"
  if [[ -n "$live" ]]; then
    live="$(release_commit "$live")"
    if [[ "$live" != "$commit" ]] && git -C "$REPO" merge-base --is-ancestor "$commit" "$live" 2>/dev/null; then
      fail "A newer commit ($live) is already live. Use --rollback to go back"
    fi
  fi

  release="$(date -u '+%Y%m%d%H%M%S')-${commit:0:7}"
  building="$RELEASES/$release"
  log "Preparing $release"
  mkdir "$building"
  git -C "$REPO" archive "$commit" | tar -x -C "$building"
  ln -s ../../shared/.env.local "$building/.env.local"
  printf '%s\n' "$commit" >"$building/public/version.txt"

  cd "$building"
  wanted="$(node -p 'require("./package.json").packageManager.split("@")[1].split("+")[0]')"
  found="$(pnpm --version)"
  [[ "$found" == "$wanted" ]] || fail "pnpm $wanted is needed, found $found"
  log "Installing dependencies"
  # The build needs the development dependencies too.
  CI=true pnpm install --frozen-lockfile --prod=false
  log "Building"
  NODE_ENV=production pnpm build
  cd "$ROOT"

  building=""
  activate "$release"
  prune
}

rollback() {
  local release="$1"
  if [[ -z "$release" ]]; then release="$(cat "$ROOT/previous" 2>/dev/null || true)"; fi
  [[ -n "$release" ]] || fail "There is no previous release"
  [[ "$release" =~ ^[0-9]{14}-[0-9a-f]{7}$ && -d "$RELEASES/$release" ]] || fail "Unknown release: $release"
  [[ "$release" != "$(current_release)" ]] || fail "$release is already live"
  activate "$release"
}

main() {
  if [[ "${1:-}" == "--list" ]]; then
    find "$RELEASES" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -r
    log "Live: $(current_release)"
    return
  fi
  check_setup
  exec 9>"$ROOT/deploy.lock"
  flock -n 9 || fail "Another deployment is running"
  case "${1:-}" in
    --rollback) rollback "${2:-}" ;;
    -*) fail "Unknown option: $1" ;;
    *) deploy "${1:-}" ;;
  esac
}

main "$@"
