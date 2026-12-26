#!/usr/bin/env bash
# session.sh — the demo user's desktop session (already inside dbus-run-session):
# window manager + the xterm that runs flow.sh, then video assembly.
set -u
export DISPLAY=:99
openbox >/tmp/openbox.log 2>&1 &
# xfce4-panel is here for one thing: its Status Tray plugin is the
# StatusNotifierItem host where the shell's tray icon lives (openbox has none).
xfce4-panel --sm-client-disable >/tmp/panel.log 2>&1 &
sleep 3
cd "$HOME"
# Keep the pointer out of the frame.
xdotool mousemove 1919 1079 2>/dev/null || true

# A VTE terminal (pango) falls back from a Latin mono face to Noto CJK for the
# Chinese step titles; xterm's single Xft face renders Latin as full-width.
xfce4-terminal --title "pi-web-desktop flow" --geometry 82x44+0+0 --font "Monospace 12" \
  --hide-menubar --hide-toolbar --hide-borders --execute bash /scenario/term.sh &
XTERM=$!
sleep 2
# Below the panel (it owns the top ~30 px).
wmctrl -r "pi-web-desktop flow" -e 0,0,32,940,1040 2>/dev/null || true

until [[ -f /out/.flow-done ]]; do sleep 2; done
sleep 3
node /scenario/captions.mjs > /out/captions.log 2>&1 || { echo "[session] captions failed:"; cat /out/captions.log; }
echo "[session] done: $(ls -la /out/*.mp4 2>/dev/null)"
touch /out/.done
kill "$XTERM" 2>/dev/null || true
pkill -x xfce4-terminal 2>/dev/null || true
pkill -x xfce4-panel 2>/dev/null || true
