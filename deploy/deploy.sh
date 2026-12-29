#!/usr/bin/env bash
# Deploy a published release of AREA, or go back to an earlier one.
#
#   ./deploy.sh <version> [owner]
#
# <version> is a tag of the images: a release (1.2.0) or a commit sha.
# The same command redeploys any earlier release.
#
# It only pulls the published images (deploy/compose.yaml has no build step).
# Then its own check looks at the running product. If the check fails, the
# previous release is restored, without anyone doing anything, and the exit
# status is 1.
set -uo pipefail

cd "$(dirname "$0")"
VERSION="${1:?usage: deploy.sh <version> [owner]}"
export OWNER="${2:-${OWNER:?give the registry owner as 2nd argument or in OWNER}}"
OWNER="$(printf '%s' "$OWNER" | tr '[:upper:]' '[:lower:]')"
STATE=.release           # the release that is running and checked
SERVER_URL="${SERVER_URL:-http://127.0.0.1:${SERVER_PORT:-8080}}"
WEB_URL_LOCAL="${WEB_URL_LOCAL:-http://127.0.0.1:${WEB_PORT:-8081}}"
CHECK_SECONDS="${CHECK_SECONDS:-90}"
COMPOSE=(docker compose -p area -f compose.yaml)
[ -f .env ] && COMPOSE+=(--env-file .env)

say() { printf '[deploy] %s\n' "$*"; }

# Start the stack on one release. Returns the status of `up`.
start() {
  export AREA_VERSION="$1"
  "${COMPOSE[@]}" pull server client_web && "${COMPOSE[@]}" up -d --remove-orphans
}

# The product checks itself, without /healthz: the running server must be the
# image that was just pulled (same commit), the API must answer a real request,
# and the web client must serve the application.
check() {
  local expected deadline
  expected="$(docker image inspect --format '{{ index .Config.Labels "org.opencontainers.image.revision" }}' \
    "ghcr.io/${OWNER}/area-server:$1")" || return 1
  [ -n "$expected" ] && [ "$expected" != "unknown" ] || { say "image $1 carries no commit"; return 1; }
  deadline=$((SECONDS + CHECK_SECONDS))
  while [ "$SECONDS" -lt "$deadline" ]; do
    body="$(curl -fsS --max-time 3 "$SERVER_URL/version" 2>/dev/null)"
    running="$(printf '%s' "$body" | sed -n 's/.*"commit":"\([^"]*\)".*/\1/p')"
    reported="$(printf '%s' "$body" | sed -n 's/.*"version":"\([^"]*\)".*/\1/p')"
    if [ "$running" = "$expected" ] && [ "$reported" = "$1" ] \
      && curl -fsS --max-time 3 "$SERVER_URL/about.json" 2>/dev/null | grep -q '"services"' \
      && curl -fsS --max-time 3 "$WEB_URL_LOCAL/" 2>/dev/null | grep -q '<div id="root">'; then
      return 0
    fi
    sleep 2
  done
  say "check failed: the server reports version '${reported:-nothing}' and commit '${running:-nothing}', expected $1 and $expected"
  return 1
}

previous=""
[ -f "$STATE" ] && previous="$(cat "$STATE")"

say "deploying $VERSION (running: ${previous:-nothing})"
if start "$VERSION" && check "$VERSION"; then
  echo "$VERSION" > "$STATE"
  say "$VERSION is running and checked"
  exit 0
fi

say "$VERSION failed its check"
if [ -z "$previous" ]; then
  say "no earlier release to restore: stopping the stack"
  "${COMPOSE[@]}" down
  exit 1
fi
say "restoring $previous"
if start "$previous" && check "$previous"; then
  say "rolled back to $previous"
else
  say "ROLLBACK FAILED: $previous does not pass its check either"
fi
exit 1
