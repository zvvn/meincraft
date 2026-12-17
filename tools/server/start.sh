#!/usr/bin/env bash
# Starts the NeoForge server and starts it again after a crash, with a growing pause so a server that
# crashes on boot does not loop hot. A clean /stop ends the loop. Put it next to run.sh.
#   ./start.sh            run in this terminal (use screen or tmux, or a systemd unit, to keep it up)
#   MAX_RESTARTS=5        give up after this many crashes in a row (default 5)
set -u
cd "$(dirname "$0")"
max=${MAX_RESTARTS:-5}
fails=0
while true; do
  started=$SECONDS
  touch .start-marker
  ./run.sh nogui
  code=$?
  # A crash in the tick loop can still exit with code 0, so a new crash report also counts as a crash.
  crashed=$(find crash-reports -name '*.txt' -newer .start-marker 2>/dev/null | head -1)
  if [ "$code" -eq 0 ] && [ -z "$crashed" ]; then
    echo "[start.sh] server stopped cleanly"
    exit 0
  fi
  # A run of more than 10 minutes was a crash in play, not on boot: start counting again.
  [ $((SECONDS - started)) -gt 600 ] && fails=0
  fails=$((fails + 1))
  newest=$(ls -t crash-reports/*.txt 2>/dev/null | head -1)
  echo "[start.sh] server exited with code $code (crash $fails of $max)${newest:+, newest crash report: $newest}"
  if [ "$fails" -ge "$max" ]; then
    echo "[start.sh] giving up: read the crash report or logs/latest.log (docs/SERVER.md, When the server crashes)"
    exit "$code"
  fi
  wait=$((fails * 15))
  echo "[start.sh] restarting in ${wait}s (Ctrl+C to stop)"
  sleep "$wait"
done
