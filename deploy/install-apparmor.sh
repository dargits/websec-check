#!/usr/bin/env bash
# Idempotently install and load the AppArmor profile for the WebSec Check container.
# Requires root (run via sudo).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="${SCRIPT_DIR}/apparmor/websec-chromium"
DEST="/etc/apparmor.d/websec-chromium"

if [ ! -f "$SRC" ]; then
  echo "AppArmor profile not found at $SRC" >&2
  exit 1
fi

install -m 0644 "$SRC" "$DEST"
apparmor_parser -r -W "$DEST"
echo "Loaded AppArmor profile: websec-chromium"
