#!/usr/bin/env bash
# Tests deploy.sh with a stand-in for docker and curl: no registry, no server.
# Proves the rollback and the redeploy of an earlier release.
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/bin" "$WORK/deploy"
cp "$HERE/deploy.sh" "$HERE/compose.yaml" "$WORK/deploy/"

# docker: `up` records the running release, `image inspect` gives the commit of a release.
cat > "$WORK/bin/docker" <<'STUB'
#!/usr/bin/env bash
case "$*" in
  *"image inspect"*) last="${*: -1}"; echo "commit-${last##*:}" ;;
  *" up "*)          echo "$AREA_VERSION" > "$FAKE/running" ;;
  *" down"*)         rm -f "$FAKE/running" ;;
esac
exit 0
STUB
# curl: the running release answers, unless it is listed in "broken".
cat > "$WORK/bin/curl" <<'STUB'
#!/usr/bin/env bash
url="${*: -1}"
running="$(cat "$FAKE/running" 2>/dev/null)"
[ -n "$running" ] || exit 7
commit="commit-$running"
grep -qx "$running" "$FAKE/broken" 2>/dev/null && commit="wrong-commit"
case "$url" in
  */version)     echo "{\"version\":\"$running\",\"commit\":\"$commit\"}" ;;
  */about.json)  echo '{"server":{"services":[]}}' ;;
  *)             echo '<div id="root"></div>' ;;
esac
STUB
printf '#!/usr/bin/env bash\nexit 0\n' > "$WORK/bin/sleep"
chmod +x "$WORK/bin/"*

export FAKE="$WORK" PATH="$WORK/bin:$PATH" CHECK_SECONDS=1
touch "$WORK/broken"
deploy() { (cd "$WORK/deploy" && ./deploy.sh "$@" > "$WORK/log" 2>&1); }
running() { cat "$WORK/running" 2>/dev/null || echo none; }
failures=0
expect() { # name, expected, got
  if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: expected '$2', got '$3'"; failures=$((failures + 1)); fi
}

deploy 1.0.0 Owner;      expect "first release is deployed" "1.0.0" "$(running)"
deploy 1.1.0 Owner;      expect "second release replaces it" "1.1.0" "$(running)"

echo 1.2.0 > "$WORK/broken"
deploy 1.2.0 Owner; status=$?
expect "broken release exits with 1" "1" "$status"
expect "broken release: previous one restored" "1.1.0" "$(running)"
expect "state still names the previous one" "1.1.0" "$(cat "$WORK/deploy/.release")"
grep -q "rolled back to 1.1.0" "$WORK/log"; expect "rollback is announced" "0" "$?"

deploy 1.0.0 Owner;      expect "an earlier release is redeployed" "1.0.0" "$(running)"

rm -f "$WORK/deploy/.release" "$WORK/running"; echo 2.0.0 > "$WORK/broken"
deploy 2.0.0 Owner; status=$?
expect "broken first release exits with 1" "1" "$status"
expect "broken first release: nothing left running" "none" "$(running)"

[ "$failures" -eq 0 ] && echo "all deploy tests passed"
exit "$failures"
