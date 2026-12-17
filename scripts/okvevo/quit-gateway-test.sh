#!/usr/bin/env bash
# Launch the packaged OkVevo app, quit it, and fail if our gateway is still running.
# Usage: scripts/okvevo/quit-gateway-test.sh [rounds] [OkVevo.app]
# Pass only when no osascript/gateway from that app remains and the marker is gone.
set -u

ROUNDS="${1:-20}"
APP="${2:-}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

if [ -z "$APP" ]; then
  DIR_APP="$ROOT/apps/desktop/release/mac-arm64/OkVevo.app"
  if [ -d "$DIR_APP" ]; then
    APP="$DIR_APP"
  else
    APP="/Applications/OkVevo.app"
  fi
fi

APP="${APP%/}"

if [ ! -d "$APP" ]; then
  echo "app not found: $APP" >&2
  exit 2
fi

HH="$HOME/Library/Application Support/OkVevo/hermes-home"
MARKER="$HH/okvevo-desktop-gateway.json"
LOG="$HH/logs/desktop.log"

ours() {
  ps -axww -o pid=,ppid=,pgid=,command= | grep -F "$APP" | grep -E 'gateway run|osascript' | grep -v grep || true
}

cleanup_ours() {
  osascript -e "tell application \"$APP\" to quit" >/dev/null 2>&1 || true
  local pids
  pids="$(ps -axww -o pid=,command= | grep -F "$APP" | grep -E 'MacOS/OkVevo$|gateway run|osascript' | grep -v grep | awk '{print $1}')"
  if [ -n "${pids}" ]; then
    # shellcheck disable=SC2086
    kill ${pids} >/dev/null 2>&1 || true
    sleep 1
    # shellcheck disable=SC2086
    kill -9 ${pids} >/dev/null 2>&1 || true
  fi
  rm -f "$MARKER"
}

for round in $(seq 1 "$ROUNDS"); do
  cleanup_ours
  open "$APP"
  ready=0
  for _ in $(seq 1 45); do
    if [ -n "$(ours)" ] && [ -f "$MARKER" ]; then
      ready=1
      break
    fi
    sleep 2
  done
  if [ "$ready" != 1 ]; then
    echo "ROUND $round FAIL gateway did not come up"
    ours || true
    exit 1
  fi
  echo "ROUND $round up"
  ours
  osascript -e "tell application \"$APP\" to quit"
  for _ in $(seq 1 30); do
    pgrep -f "$APP/Contents/MacOS/OkVevo" >/dev/null || break
    sleep 1
  done
  sleep 10
  left="$(ours)"
  if [ -n "$left" ] || [ -f "$MARKER" ]; then
    echo "ROUND $round FAIL"
    printf '%s\n' "$left"
    if [ -f "$MARKER" ]; then
      echo "MARKER present"
      cat "$MARKER"
    else
      echo "MARKER gone"
    fi
    if [ -f "$LOG" ]; then
      echo "----- desktop.log -----"
      grep 'okvevo-gateway' "$LOG" | tail -30
    fi
    exit 1
  fi
  echo "ROUND $round PASS"
done

echo "PASS $ROUNDS/$ROUNDS"
exit 0
