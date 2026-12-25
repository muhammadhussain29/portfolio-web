#!/usr/bin/env bash
#
# Builds one commit of the portfolio as a Docker image on the server and puts it
# into the existing Docker Compose service. Nothing else on the server is touched:
# no other service, volume, network or Compose file.
#
#   deploy.sh --check              compare the settings with the running container
#   deploy.sh [commit]             deploy a commit of main (default: the latest)
#   deploy.sh --rollback [name]    go back to the previous release, or to a named one
#   deploy.sh --list               list the releases
#   deploy.sh --ssh                for authorized_keys: deploys the commit GitHub asks for
#
# Runs from a copy in a directory of its own on the server, which GitHub Actions
# expects at <SERVER_DEPLOY_PATH>/portfolio-deploy:
#
#   deploy.sh, deploy.conf   this script and its settings
#   repo.git/                mirror of the GitHub repository
#   releases/<name>/         per release: its commit and a small Compose override
#
# The override only sets the image, the build and the production env file of the
# one service. Ports, networks, volumes and labels still come from the Compose
# files that already run the site.
#
# A new image is built and tried out in a separate container while the site keeps
# running. Only then is the site's container replaced. If the new one doesn't
# become healthy, the previous image is put back.
#
# deploy.conf is a small shell file. Take the values from the running container:
#
#   PROJECT="..."                  Compose project name
#   PROJECT_DIR="/..."             Compose project directory
#   COMPOSE_FILES=("/...")         every Compose file of the project, in order
#   SERVICE="..."                  the portfolio's service
#   ENV_FILE="/..."                production settings; only read, never written
#   COMPOSE_ENV_FILE="/..."        optional, if Compose is started with --env-file
#   KEEP_RELEASES=3                optional

set -Eeuo pipefail
umask 027

readonly REPO_URL="https://github.com/muhammadhussain29/portfolio-web.git"
readonly BRANCH="main"
readonly IMAGE="portfolio-web-release"
readonly CANDIDATE="portfolio-web-candidate"
# The image that ran before this script was used for the first time.
readonly ORIGINAL="original"
readonly RELEASE_NAME='^[0-9]{14}-[0-9a-f]{7}$'
readonly PUBLIC_SETTINGS=(NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_GOATCOUNTER_URL NEXT_PUBLIC_TURNSTILE_SITE_KEY)
readonly ATTEMPTS=30

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
readonly ROOT
readonly REPO="$ROOT/repo.git" RELEASES="$ROOT/releases"

PROJECT="" PROJECT_DIR="" SERVICE="" ENV_FILE="" COMPOSE_ENV_FILE=""
COMPOSE_FILES=()
KEEP_RELEASES=3
source_dir=""
unfinished=""

log() { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$*"; }
fail() {
  printf '[%s] FAILED: %s\n' "$(date '+%H:%M:%S')" "$*" >&2
  exit 1
}

# Removes only what this run made and didn't finish.
cleanup() {
  if [[ -n "$source_dir" ]]; then
    docker rm -f "$CANDIDATE" >/dev/null 2>&1 || true
    rm -rf -- "$source_dir"
  fi
  if [[ -n "$unfinished" ]]; then remove_release "$unfinished"; fi
}
trap cleanup EXIT

# compose <release or ""> <arguments>: always this one project, never a guess.
compose() {
  local release="$1" file arguments=(--project-name "$PROJECT" --project-directory "$PROJECT_DIR")
  shift
  if [[ -n "$COMPOSE_ENV_FILE" ]]; then arguments+=(--env-file "$COMPOSE_ENV_FILE"); fi
  for file in "${COMPOSE_FILES[@]}"; do arguments+=(--file "$file"); done
  if [[ -n "$release" ]]; then arguments+=(--file "$RELEASES/$release/compose.yml"); fi
  docker compose "${arguments[@]}" "$@"
}

# The site's container, found by the labels Compose gave it.
container() {
  docker ps "$@" --quiet --no-trunc --filter "label=com.docker.compose.project=$PROJECT" \
    --filter "label=com.docker.compose.service=$SERVICE" --filter "label=com.docker.compose.oneoff=False"
}

# The release in use, read from Docker itself. Empty if this script didn't start it.
live_release() {
  local id image
  id="$(container)"
  image="$(docker inspect --format '{{.Config.Image}}' "$id")"
  if [[ "$image" == "$IMAGE:"* && -d "$RELEASES/${image#*:}" ]]; then printf '%s' "${image#*:}"; fi
}

commit_of() { cat "$RELEASES/$1/commit" 2>/dev/null || true; }

remove_release() {
  [[ "$1" =~ $RELEASE_NAME ]] || return 0
  docker image rm "$IMAGE:$1" >/dev/null 2>&1 || true
  rm -rf -- "${RELEASES:?}/$1"
}

# answers <container> <commit>: the home page works and this exact commit is served.
answers() {
  docker exec "$1" node -e '
    const base = `http://127.0.0.1:${process.env.PORT || 3000}`;
    Promise.all([fetch(`${base}/version.txt`).then((r) => (r.ok ? r.text() : "")), fetch(base)])
      .then(([version, home]) => process.exit(home.ok && version.trim() === process.argv[1] ? 0 : 1))
      .catch(() => process.exit(1));
  ' "$2" >/dev/null 2>&1
}

healthy() {
  local release="$1" commit id state attempt
  commit="$(commit_of "$release")"
  for ((attempt = 1; attempt <= ATTEMPTS; attempt++)); do
    sleep 2
    id="$(container)"
    if [[ -z "$id" ]]; then continue; fi
    if [[ -n "$commit" ]]; then
      if answers "$id" "$commit"; then return 0; fi
    else
      # The original image has no version to ask for, so Docker's own state has to do.
      state="$(docker inspect --format '{{.State.Status}} {{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$id")"
      if [[ "$state" == "running healthy" ]] || { [[ "$state" == "running none" ]] && ((attempt >= 5)); }; then return 0; fi
    fi
  done
  return 1
}

# Replaces the one container. --no-deps leaves the services it depends on alone.
start() { compose "$1" up --detach --no-deps --no-build --pull never "$SERVICE"; }

activate() {
  local release="$1" previous="$2"
  log "Replacing the container of $SERVICE with $release"
  if start "$release" && healthy "$release"; then
    printf '%s\n' "$previous" >"$ROOT/previous"
    log "Healthy: $release is live"
    return 0
  fi
  # Container logs can hold personal details, and GitHub's logs are public.
  log "$release is not healthy. State: $(docker inspect --format '{{.State.Status}}, exit code {{.State.ExitCode}}' "$(container --all | head -n 1)" 2>/dev/null || echo 'no container')"
  log "Returning to $previous"
  if start "$previous" && healthy "$previous"; then fail "$release was rejected. $previous is live again"; fi
  fail "$release was rejected and $previous did not come back either. Check the container now"
}

# Keeps the image that is running now under a name of its own, so it can be put back.
save_original() {
  mkdir -p "$RELEASES/$ORIGINAL"
  docker tag "$(docker inspect --format '{{.Image}}' "$(container)")" "$IMAGE:$ORIGINAL"
  printf 'services:\n  "%s":\n    image: "%s"\n    build: !reset null\n' "$SERVICE" "$IMAGE:$ORIGINAL" >"$RELEASES/$ORIGINAL/compose.yml"
  log "Saved the running image as $IMAGE:$ORIGINAL"
}

# The value of one setting, without surrounding quotes. The file is never executed.
setting() {
  local value
  value="$(sed -n "s/^[[:space:]]*$1=//p" "$ENV_FILE" | tail -n 1 | tr -d '\r')"
  value="${value%"${value##*[![:space:]]}"}"
  if [[ "$value" =~ ^\"(.*)\"$ || "$value" =~ ^\'(.*)\'$ ]]; then value="${BASH_REMATCH[1]}"; fi
  printf '%s' "$value"
}

check_setup() {
  local tool file version ids services
  [[ -f "$ROOT/deploy.conf" ]] || fail "deploy.conf is missing in $ROOT"
  # shellcheck source=/dev/null
  source "$ROOT/deploy.conf"
  for tool in docker git tar flock; do
    command -v "$tool" >/dev/null || fail "$tool was not found on PATH"
  done
  docker info >/dev/null 2>&1 || fail "This user can't use Docker"
  version="$(docker compose version --short 2>/dev/null || true)"
  [[ "$(printf '%s\n' 2.24.4 "${version#v}" | sort -V | head -n 1)" == "2.24.4" ]] || fail "Docker Compose 2.24.4 or newer is needed, found ${version:-none}"
  [[ -n "$PROJECT" && -n "$SERVICE" && -n "$ENV_FILE" ]] || fail "deploy.conf must set PROJECT, SERVICE and ENV_FILE"
  [[ -d "$PROJECT_DIR" ]] || fail "PROJECT_DIR is not a directory"
  ((${#COMPOSE_FILES[@]} > 0)) || fail "deploy.conf must set COMPOSE_FILES"
  for file in "${COMPOSE_FILES[@]}" "$ENV_FILE" ${COMPOSE_ENV_FILE:+"$COMPOSE_ENV_FILE"}; do
    [[ "$file" == /* && -r "$file" ]] || fail "Not a readable absolute path: $file"
  done
  [[ "$KEEP_RELEASES" =~ ^[1-9][0-9]*$ ]] || fail "KEEP_RELEASES must be a positive number"
  [[ -n "$(setting NEXT_PUBLIC_SITE_URL)" ]] || fail "NEXT_PUBLIC_SITE_URL is not set in the env file"
  [[ -n "$(setting NEXT_PUBLIC_GOATCOUNTER_URL)" ]] || log "Note: NEXT_PUBLIC_GOATCOUNTER_URL is not set, so visits won't be counted"
  services="$(compose "" config --services 2>/dev/null || true)"
  grep -qxF -- "$SERVICE" <<<"$services" || fail "The Compose files are not valid or have no service named $SERVICE"
  # Only ever update a service that already runs, so a wrong setting can't start a second site.
  ids="$(container)"
  [[ -n "$ids" ]] || fail "No running container belongs to service $SERVICE of project $PROJECT"
  [[ "$(wc -l <<<"$ids")" -eq 1 ]] || fail "Service $SERVICE runs more than one container, which this script doesn't support"
  mkdir -p "$RELEASES"
}

check() {
  local id release
  id="$(container)"
  release="$(live_release)"
  docker inspect --format 'Container  {{.Name}} ({{.State.Status}})
Image      {{.Config.Image}}
Command    {{json .Config.Entrypoint}} {{json .Config.Cmd}}
Ports      {{json .HostConfig.PortBindings}}
Networks   {{range $name, $_ := .NetworkSettings.Networks}}{{$name}} {{end}}
Mounts     {{range .Mounts}}{{.Type}}:{{.Destination}} {{end}}
Files      {{index .Config.Labels "com.docker.compose.project.config_files"}}' "$id"
  log "Release: ${release:-none yet, this container was not started by deploy.sh}"
  log "The settings match a running container. Nothing was changed"
}

fetch() {
  if [[ ! -d "$REPO" ]]; then git clone --quiet --bare "$REPO_URL" "$REPO"; fi
  [[ "$(git -C "$REPO" config --get remote.origin.url)" == "$REPO_URL" ]] || fail "$REPO does not belong to $REPO_URL"
  git -C "$REPO" fetch --quiet origin "+refs/heads/$BRANCH:refs/heads/$BRANCH"
}

write_override() {
  local release="$1" name
  {
    printf 'services:\n  "%s":\n    image: "%s"\n' "$SERVICE" "$IMAGE:$release"
    printf '    build: !override\n      context: "%s"\n      args:\n' "$source_dir"
    for name in "${PUBLIC_SETTINGS[@]}"; do printf '        - %s\n' "$name"; done
    printf '    env_file:\n      - "%s"\n' "$ENV_FILE"
  } >"$RELEASES/$release/compose.yml"
}

# Starts the image next to the site, without network, settings or ports.
try_out() {
  local release="$1" commit="$2" attempt
  docker rm -f "$CANDIDATE" >/dev/null 2>&1 || true
  docker run --detach --name "$CANDIDATE" --network none "$IMAGE:$release" >/dev/null
  for ((attempt = 1; attempt <= ATTEMPTS; attempt++)); do
    sleep 1
    if answers "$CANDIDATE" "$commit"; then
      docker rm -f "$CANDIDATE" >/dev/null
      return 0
    fi
    if [[ "$(docker inspect --format '{{.State.Running}}' "$CANDIDATE")" != "true" ]]; then break; fi
  done
  # Safe to show: this container was given no settings and had no visitors.
  docker logs --tail 30 "$CANDIDATE" 2>&1 || true
  return 1
}

deploy() {
  local commit="$1" previous live name release
  fetch
  if [[ -z "$commit" ]]; then commit="$(git -C "$REPO" rev-parse "refs/heads/$BRANCH")"; fi
  [[ "$commit" =~ ^[0-9a-f]{40}$ ]] || fail "Expected a full commit hash"
  git -C "$REPO" merge-base --is-ancestor "$commit" "refs/heads/$BRANCH" 2>/dev/null || fail "$commit is not on $BRANCH"

  previous="$(live_release)"
  live="$(commit_of "$previous")"
  if [[ -n "$live" && "$live" != "$commit" ]] && git -C "$REPO" merge-base --is-ancestor "$commit" "$live" 2>/dev/null; then
    fail "A newer commit ($live) is already live. Use --rollback to go back"
  fi

  release="$(date -u '+%Y%m%d%H%M%S')-${commit:0:7}"
  log "Building $release. The site keeps running"
  unfinished="$release"
  mkdir "$RELEASES/$release"
  printf '%s\n' "$commit" >"$RELEASES/$release/commit"
  source_dir="$(mktemp -d "$ROOT/source.XXXXXX")"
  git -C "$REPO" archive "$commit" | tar -x -C "$source_dir"
  printf '%s\n' "$commit" >"$source_dir/public/version.txt"
  # Readable for the user inside the image, whatever the umask is here.
  chmod -R a+rX "$source_dir"
  write_override "$release"
  # Only the public settings are passed to the build.
  for name in "${PUBLIC_SETTINGS[@]}"; do export "$name=$(setting "$name")"; done
  compose "$release" build "$SERVICE" || fail "The image could not be built. The site was not touched"
  log "Trying the new image out"
  try_out "$release" "$commit" || fail "The new image doesn't work. The site was not touched"

  if [[ -z "$previous" ]]; then
    save_original
    previous="$ORIGINAL"
  fi
  activate "$release" "$previous"
  unfinished=""
  prune
}

# Removes old images of this script only, never the live, the previous or the original one.
prune() {
  local live previous name
  live="$(live_release)"
  previous="$(cat "$ROOT/previous" 2>/dev/null || true)"
  while IFS= read -r name; do
    if [[ "$name" == "$live" || "$name" == "$previous" ]]; then continue; fi
    log "Removing old release $name"
    remove_release "$name"
  done < <(releases | tail -n "+$((KEEP_RELEASES + 1))")
}

releases() {
  local path
  for path in "$RELEASES"/*/; do
    path="$(basename "$path")"
    if [[ "$path" =~ $RELEASE_NAME ]]; then printf '%s\n' "$path"; fi
  done | sort -r
}

rollback() {
  local release="$1" live
  live="$(live_release)"
  if [[ -z "$live" ]]; then fail "The running container was not started by this script, so there is nothing to roll back"; fi
  if [[ -z "$release" ]]; then release="$(cat "$ROOT/previous" 2>/dev/null || true)"; fi
  [[ "$release" =~ $RELEASE_NAME || "$release" == "$ORIGINAL" ]] || fail "Unknown release: ${release:-none}"
  docker image inspect "$IMAGE:$release" >/dev/null 2>&1 && [[ -d "$RELEASES/$release" ]] || fail "Unknown release: $release"
  [[ "$release" != "$live" ]] || fail "$release is already live"
  activate "$release" "$live"
}

main() {
  local action="${1:-}" argument="${2:-}"
  if [[ "$action" == "--ssh" ]]; then
    # The key can only deploy: whatever was sent, only a commit hash at its end is used.
    [[ "${SSH_ORIGINAL_COMMAND:-}" =~ (^|[[:space:]])([0-9a-f]{40})$ ]] || fail "This key can only deploy a commit"
    action="${BASH_REMATCH[2]}"
  fi
  check_setup
  exec 9>"$ROOT/deploy.lock"
  flock -n 9 || fail "Another deployment is running"
  case "$action" in
    --check) check ;;
    --list)
      releases
      log "Live: $(live_release)"
      ;;
    --rollback) rollback "$argument" ;;
    -*) fail "Unknown option: $action" ;;
    *) deploy "$action" ;;
  esac
}

main "$@"
