#!/usr/bin/env bash
# run.sh — container entrypoint (root). Starts the virtual display, then a
# D-Bus session for the demo user, runs the recorded flow in an xterm, and
# finally assembles the captioned video into /out.
#
# Mounts expected:
#   /deb       the built pi-web-desktop deb (read-only)
#   /scenario  this directory (read-only)
#   /out       output: raw clips, timeline.ndjson, pi-web-desktop-flow.mp4
set -euo pipefail
OUT=/out
mkdir -p "$OUT/raw"
chown -R 1001:1001 "$OUT"
rm -f "$OUT/.flow-done" "$OUT/timeline.ndjson"

export DISPLAY=:99
Xvfb :99 -ac -screen 0 1920x1080x24 -nolisten tcp >/tmp/xvfb.log 2>&1 &
sleep 1

# The desktop session runs entirely as the demo user (its HOME is what the
# launcher installs into), inside a session bus so GTK/WebKit/tray code sees a
# normal desktop.
# `runuser -` (login) resets the environment and would drop the bus address and
# LANG; hand the demo user a complete desktop-session environment instead.
exec runuser -u desk -- env HOME=/home/desk USER=desk LOGNAME=desk SHELL=/bin/bash \
  TERM=xterm LANG=C.UTF-8 PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin \
  DISPLAY=:99 dbus-run-session -- bash /scenario/session.sh
