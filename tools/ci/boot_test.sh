#!/usr/bin/env bash
# Boots a real headless NeoForge server with this pack, runs /arpg selftest from the console, stops it,
# then checks the logs (tools/ci/scan_logs.py). Exit code 1 if anything failed.
#
# Usage: tools/ci/boot_test.sh [server dir]      (needs Java 21, Python 3.11+, curl)
#   MOD_CACHE=<dir>   keep downloaded mods between runs
#   BOOT_TIMEOUT=900  seconds to wait for "Done"
set -euo pipefail

REPO=$(cd "$(dirname "$0")/../.." && pwd)
SRV=$(mkdir -p "${1:-$REPO/.ci-server}" && cd "${1:-$REPO/.ci-server}" && pwd)
CACHE=${MOD_CACHE:-$SRV/.mod-cache}
BOOT_TIMEOUT=${BOOT_TIMEOUT:-900}
NF=$(grep '^neoforge' "$REPO/pack.toml" | cut -d'"' -f2)

echo "== NeoForge $NF server in $SRV"
if [ ! -f "$SRV/run.sh" ] || ! grep -q "$NF" "$SRV/run.sh"; then
  curl -fsSL --retry 4 -o "$SRV/installer.jar" \
    "https://maven.neoforged.net/releases/net/neoforged/neoforge/$NF/neoforge-$NF-installer.jar"
  (cd "$SRV" && java -jar installer.jar --installServer . > installer.log 2>&1) || { tail -40 "$SRV/installer.log"; exit 1; }
fi

echo "== Mods and pack files"
rm -rf "$SRV/mods" "$SRV/kubejs" "$SRV/config" "$SRV/world" "$SRV/logs" "$SRV/crash-reports"
python3 -I "$REPO/tools/ci/fetch_server_pack.py" "$REPO" "$SRV" --cache "$CACHE"

cd "$SRV"
echo "eula=true" > eula.txt
cat > server.properties <<PROPS
online-mode=false
level-seed=meincraft-ci
level-name=world
difficulty=easy
spawn-protection=0
view-distance=4
simulation-distance=4
max-tick-time=-1
sync-chunk-writes=false
PROPS
echo "-Xms2G -Xmx6G" > user_jvm_args.txt

rm -f console && mkfifo console
./run.sh nogui < console > server.out 2>&1 &
PID=$!
exec 3> console   # keeps the console open; commands are written here

wait_for() {  # wait_for <pattern> <seconds>
  local end=$((SECONDS + $2))
  while [ $SECONDS -lt $end ]; do
    grep -qE "$1" server.out 2>/dev/null && return 0
    kill -0 $PID 2>/dev/null || return 1
    sleep 2
  done
  return 1
}

STATUS=0
if wait_for 'Done \(' "$BOOT_TIMEOUT"; then
  echo "== Server is up after ${SECONDS}s, running /arpg selftest"
  echo "weather clear 6000" >&3
  echo "time set day" >&3
  sleep 5
  echo "arpg selftest" >&3
  wait_for 'ARPG SELFTEST RESULT|Unknown or incomplete command|unexpected error occurred trying to execute' 900 || echo "selftest did not finish"
  sleep 2
else
  echo "== Server did not reach Done"
  STATUS=1
fi
echo "stop" >&3 2>/dev/null || true
exec 3>&-
for _ in $(seq 1 60); do kill -0 $PID 2>/dev/null || break; sleep 2; done
kill -9 $PID 2>/dev/null || true

echo "== Self-test output (passes are in logs/kubejs/server.log)"
grep -aE "selftest|ARPG SELFTEST|Unknown or incomplete" server.out | cut -c1-300 | tail -250 || true
# A command that failed: the lines just before it usually say why
grep -aE -B8 "unexpected error occurred trying to execute" server.out | cut -c1-400 | tail -60 || true
grep -a "\[selftest\]" logs/kubejs/server.log 2>/dev/null | grep -av " PASS " | cut -c1-300 | tail -100 || true
echo "== Self-test failures with their details"
grep -a "\[selftest\] FAIL" logs/kubejs/server.log 2>/dev/null | cut -c1-400 | tail -40 || true
echo "== Last lines of the server output"
tail -25 server.out | cut -c1-300

python3 -I "$REPO/tools/ci/scan_logs.py" "$SRV" || STATUS=1
exit $STATUS
