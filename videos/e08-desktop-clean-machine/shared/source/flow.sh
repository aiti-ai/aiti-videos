#!/usr/bin/env bash
# flow.sh — the recorded desktop scenario (entry-point model). Runs inside an
# xterm on the virtual display as the demo user; every step is one recorded clip.
# Clip speeds are applied in post-production (captions.mjs: a clip plays at its
# own speed unless it is longer than MAX_SECONDS).
#
# What it shows: the desktop icon runs the SHELL (aiti-desktop-widget --app
# app.json); the shell starts the launcher on a random loopback port and shows
# its home UI; pi-web is installed from that UI, an instance is added and
# entered (same window), the back-to-launcher link returns; then the service
# control plane, a foreign port, a stale launch record, login autostart and the
# teardown.
set -u
export DISPLAY=:99
# Everything shown in the xterm is also appended to a log, so the run can be
# followed from outside the container and kept as a transcript.
exec > >(tee -a /out/flow.log) 2>&1
# Terminal capability probes (debconf and friends) answer on the tty; without a
# reader their replies would be echoed as garbage into the recording.
stty -echo 2>/dev/null || true
OUT=/out
RAW=$OUT/raw
mkdir -p "$RAW"
FPS=15
FFMPEG=""
DEB=$(ls /deb/pi-web-desktop_*.deb 2>/dev/null | head -1)
STATE_DIR="$HOME/.local/state/pi-web-desktop"
SHELL_BIN=/usr/lib/pi-web-desktop/aiti-desktop-widget
APP_JSON=/usr/lib/pi-web-desktop/app.json
# Exactly the menu entry's Exec (read from the installed .desktop file below).
LAUNCH=()
LOG=$OUT/shell.log

step() { echo; echo -e "\e[1;7m $* \e[0m"; echo; sleep 2; }
run() {
  echo -e "\e[1;33m\$ $*\e[0m"
  "$@"
  local rc=$?
  echo -e "\e[90m(exit $rc)\e[0m"
  sleep 1.2
  return $rc
}
clip_begin() {
  CLIP="$1"; CLIP_TITLE="$2"
  ffmpeg -loglevel error -y -f x11grab -framerate "$FPS" -video_size 1920x1080 -i :99 \
    -c:v libx264 -preset ultrafast -crf 18 -pix_fmt yuv420p "$RAW/$CLIP.mkv" &
  FFMPEG=$!
  sleep 0.7
  step "$2"
}
clip_end() {
  kill -INT "$FFMPEG" 2>/dev/null; wait "$FFMPEG" 2>/dev/null
  printf '{"id":"%s","title":"%s"}\n' "$CLIP" "$CLIP_TITLE" >> "$OUT/timeline.ndjson"
  FFMPEG=""
  sleep 0.5
}
tick() {
  local label="$1" n=0
  while :; do
    n=$((n + 1))
    echo -e "\e[90m   ⏳ $label … $((n * 10))s\e[0m"
    sleep 10
  done
}
stop_tick() { kill "$1" 2>/dev/null; wait "$1" 2>/dev/null; }
win_id() { xdotool search --name '^pi-web$' 2>/dev/null | head -1; }
place_window() { local id; id=$(win_id); [[ -n "$id" ]] && wmctrl -i -r "$id" -e 0,980,32,940,1048; }
wait_window() {
  local t=0
  until [[ -n "$(win_id)" ]]; do
    sleep 1; t=$((t + 1))
    (( t >= ${1:-900} )) && return 1
  done
  return 0
}
# The launcher's URL is printed on the shell's stdout (forwarded from the launcher).
home_url() { grep -oE 'http://127\.0\.0\.1:[0-9]+/t/[0-9a-f]+/' "$LOG" 2>/dev/null | head -1; }
api() { local method=$1 path=$2 body=${3:-}; if [[ -n "$body" ]]; then curl -s -X "$method" -H 'content-type: application/json' -d "$body" "$(home_url)$path"; else curl -s -X "$method" "$(home_url)$path"; fi; }
piweb_installed() { api GET api/state | grep -q '"resolved":"[^"]'; }
port_up() { (exec 3<>/dev/tcp/127.0.0.1/30141) 2>/dev/null; }

clear
step "pi-web 桌面版 · 入口 = 窗口壳（app.json 引导启动器）· 干净机器实录"
sleep 2

# ① install the package -------------------------------------------------------------------------
clip_begin 01-install-deb "① 干净机器：安装 pi-web-desktop deb（apt 解析 nodejs 与 WebKitGTK 依赖）"
run sudo apt-get update -qq
run sudo apt-get install -y -qq "$DEB"
run dpkg -L pi-web-desktop
grep -E '^(Exec|StartupWMClass)=' /usr/share/applications/pi-web-desktop.desktop | sed 's/^/   /'
clip_end

# ② clean state ---------------------------------------------------------------------------------
clip_begin 02-clean "② 安装后的「干净」状态：没有 pi-web、没有服务、没有状态文件"
run which pi-web
run pi-web-desktop --version
run pi-web-desktop --serve status
run ls "$STATE_DIR"
run ls -a "$HOME"
clip_end

# ③ double-click the icon: the shell starts, reads app.json, runs the launcher ------------------
clip_begin 03-icon "③ 双击图标 = 壳 --app app.json：找一个 node/bun，起启动器（随机 loopback 端口），窗口显示主界面"
EXEC=$(sed -n 's/^Exec=//p' /usr/share/applications/pi-web-desktop.desktop)
echo "菜单项 Exec: $EXEC"
read -r -a LAUNCH <<< "$EXEC"
: > "$LOG"
"${LAUNCH[@]}" >> "$LOG" 2>&1 &
wait_window 120 || echo "!! 窗口未出现"
place_window
sleep 3
echo "启动器地址（壳从启动器的 stdout 取得）: $(home_url)"
run bash -c "curl -s $(home_url)api/state | head -c 400; echo"
clip_end

# ④ install pi-web from the UI -------------------------------------------------------------------
clip_begin 04-install-ui "④ 在主界面安装 pi-web：进度经 SSE 推到这个窗口；装好后状态条变为已安装"
api POST api/install > /dev/null &
tick "安装 pi-web（bun 全局安装）" & TICK=$!
# The same SSE stream the page listens to; no polling.
timeout 300 curl -sN "$(home_url)api/install/events" | grep -m1 -oE '"phase":"(done|failed|cancelled)"'
stop_tick "$TICK"
echo "已安装: $(api GET api/state | grep -o '\"version\":\"[^\"]*\"' | head -1)"
clip_end

# ⑤ add an instance and enter it ------------------------------------------------------------------
clip_begin 05-enter "⑤ 添加本机实例（端口 30141）并「进入」：服务启动，同一个窗口变成 pi-web，不再有列表"
api POST api/instances '{"name":"pi-web","kind":"local","port":30141}' > /dev/null
echo "实例列表: $(api GET api/instances | head -c 160)"
api POST api/instances/pi-web/open
tick "首次启动 pi-web（扩展依赖 reconcile）" & TICK=$!
for i in $(seq 1 150); do port_up && break; sleep 2; done
stop_tick "$TICK"
sleep 6
run pi-web-desktop --serve status
clip_end

# ⑥ back to the launcher from the injected link -------------------------------------------------
clip_begin 06-back "⑥ 实例页左下角的「⌂ 启动器」：回到主界面（远程实例同样有，不依赖页面能力）"
# The link is fixed at 16px from the left and bottom of the window's viewport.
WIN=$(xdotool getwindowgeometry "$(win_id)" | sed -n 's/.*Position: \([0-9-]*\),\([0-9-]*\).*/\1 \2/p')
read -r WX WY <<< "$WIN"
BTN_X=$((WX + 56)); BTN_Y=$((WY + 1048 - 31))
xdotool mousemove "$BTN_X" "$BTN_Y" click 1
sleep 4
echo "点击后窗口可见: $(wmctrl -l | grep -c ' pi-web$') 个；主界面在跑: $(curl -s -o /dev/null -w '%{http_code}' "$(home_url)")"
ffmpeg -loglevel error -y -f x11grab -video_size 1920x1080 -i :99 -frames:v 1 "$OUT/back-click.png"
clip_end

# ⑦ close = hide, single instance ----------------------------------------------------------------
clip_begin 07-close "⑦ 点 X = 隐藏到托盘（服务继续）；再点图标不开第二个窗口，把已有窗口显示回来"
run wmctrl -i -c "$(win_id)"
sleep 3
echo "隐藏后 xdotool 仍能找到: $(xdotool search --name '^pi-web$' | wc -l) 个"
run pi-web-desktop --serve status
# The hand-off is the point: the second launch must reach the open window and
# leave again (the shell's exit watchdog guarantees it).
timeout 40 "${LAUNCH[@]}" > /tmp/second.log 2>&1 &
SECOND=$!
sleep 8
grep -E "already open" /tmp/second.log | sed 's/^/   /'
wait "$SECOND"; echo "第二次启动 exit=$?（0 = 交接后自行退出）"
place_window
sleep 2
clip_end

# ⑧ control plane ------------------------------------------------------------------------------
clip_begin 08-control "⑧ 服务控制面：status / stop（退出码 0）/ 再 stop（退出码 1，无可停）"
run pi-web-desktop --serve status
run pi-web-desktop --serve stop
run pi-web-desktop --serve stop
run pi-web-desktop --serve status
clip_end

# ⑨ foreign port --------------------------------------------------------------------------------
clip_begin 09-foreign "⑨ 端口被别的服务占用：拒绝 attach，不把壳的 loopback 能力交给陌生进程"
python3 -m http.server 30141 --bind 127.0.0.1 >/dev/null 2>&1 & PY=$!
sleep 2
run curl -sI http://127.0.0.1:30141/
run pi-web-desktop --serve start --no-window
run pi-web-desktop --serve status
kill "$PY" 2>/dev/null; sleep 1
clip_end

# ⑩ stale launch record ------------------------------------------------------------------------
clip_begin 10-stale "⑩ 陈旧记录自愈：记录的 pid 已被别的进程复用 → 丢弃记录重新启动，不等待也不误杀"
STALE_PID=$(pgrep -o -x openbox)
mkdir -p "$STATE_DIR"
cat > "$STATE_DIR/servers.json" <<EOF
{
  "version": 1,
  "servers": {
    "30141": {
      "pid": $STALE_PID,
      "port": 30141,
      "url": "http://127.0.0.1:30141/",
      "runtime": "bun",
      "cli": "stale",
      "log": "stale",
      "startedAt": "2026-12-18T00:00:00.000Z",
      "startedByDesktop": true
    }
  }
}
EOF
echo "pid $STALE_PID 实际是: $(tr '\0' ' ' < "/proc/$STALE_PID/cmdline")"
run pi-web-desktop --serve start --no-window
run pi-web-desktop --serve status
clip_end

# ⑪ autostart -----------------------------------------------------------------------------------
clip_begin 11-autostart "⑪ 登录自启：条目钉死解析结果与端口并 --install never（登录时绝不安装、不弹页）"
run pi-web-desktop --install-autostart
run cat "$HOME/.config/autostart/pi-web-desktop.desktop"
EXEC2=$(sed -n 's/^Exec=//p' "$HOME/.config/autostart/pi-web-desktop.desktop")
echo "# 模拟登录会话：最小环境变量执行 Exec"
run env -i HOME="$HOME" PATH=/usr/bin:/bin sh -c "$EXEC2"
clip_end

# ⑫ teardown ------------------------------------------------------------------------------------
clip_begin 12-teardown "⑫ 收尾：停服务、关窗口，无残留进程"
run pi-web-desktop --serve stop
pkill -f '^/usr/lib/pi-web-desktop/aiti-desktop-widget' 2>/dev/null
pkill -f 'pi-web-desktop\.mjs --home' 2>/dev/null
pkill -f 'pi-web\.js start' 2>/dev/null
pkill -f 'next-server' 2>/dev/null
sleep 3
run pgrep -af 'pi-web|next-server'
clip_end

step "全部步骤完成"
echo
echo "TIMELINE:"; cat "$OUT/timeline.ndjson"
pkill -f '^/usr/lib/pi-web-desktop/aiti-desktop-widget' 2>/dev/null
pkill -f 'pi-web-desktop\.mjs --home' 2>/dev/null
exit 0
