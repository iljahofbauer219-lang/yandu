#!/bin/bash
# 唯一重启入口：清 dev+打包全部实例与 Singleton 残锁，干净环境起 dev 构建并自验新实例生效。
# 禁止 pkill -f "cross-border-sourcing-desktop"：该串只命中 Helper，会留主进程白屏僵尸。
set -u
cd "$(dirname "$0")/.."
PORT=47823

# 热更来源守卫：hot 包若来自落后于当前 HEAD 的提交（其它工作区旧构建覆盖 ~/yandu-hot），
# 拒绝重启防静默回退（2026-12-25 并行 worktree 覆盖事故）；缺失(legacy)/分叉/领先只警告不拦。
hot_dir="${YANDU_HOT_DIR:-$HOME/yandu-hot}"
export YANDU_HOT_DIR="$hot_dir"
src_file="$hot_dir/build-source.json"
if [ -f "$src_file" ]; then
  hot_commit=$(node -e "try{process.stdout.write(String(JSON.parse(require('node:fs').readFileSync(process.argv[1],'utf8')).commit||''))}catch{process.stdout.write('')}" "$src_file")
  head_commit=$(git rev-parse HEAD 2>/dev/null || echo "")
  if [ -n "$hot_commit" ] && [ -n "$head_commit" ] && [ "$hot_commit" != "$head_commit" ] && git merge-base --is-ancestor "$hot_commit" "$head_commit" 2>/dev/null; then
    echo "[restart] 失败：热更包来源提交 $hot_commit 落后于当前 HEAD $head_commit（其它工作区旧构建覆盖）；请先在本仓跑 npm run hot:sync 再重启" >&2
    exit 1
  fi
fi

# 中文进程名 grep 受 locale 影响不可靠（实测同串 ps 可见但 grep 0 命中），
# 只用单字节 ASCII 特征匹配；杀完必须复查端口持有者兜底。
pids=$( { ps -eo pid,args -ww | grep -E "node_modules/\.pnpm/electron[^ ]*/Electron\.app/Contents/MacOS/Electron \." ; \
          ps -eo pid,args -ww | grep -E "^[ ]*[0-9]+ /Users/[^ ]*\.app/Contents/MacOS/[^ ]*$" ; } | grep -v grep | awk '{print $1}' | sort -u | tr '\n' ' ')
if [ -n "${pids// /}" ]; then
  echo "[restart] 杀旧实例: $pids"
  kill $pids 2>/dev/null
  sleep 3
  kill -9 $pids 2>/dev/null || true
  sleep 1
fi

holder=$(lsof -nP -i :$PORT -sTCP:LISTEN -t 2>/dev/null | head -1)
if [ -n "$holder" ]; then
  hpath=$(ps -p "$holder" -o comm= 2>/dev/null || echo "")
  case "$hpath" in
    *"$PORT"*|*"Qoder"*|*"Xmind"*) echo "[restart] 失败：端口持有者非目标应用（$hpath），请人工确认" >&2; exit 1 ;;
  esac
  echo "[restart] 兜底杀端口持有者: $holder ($hpath)"
  kill "$holder" 2>/dev/null; sleep 3; kill -9 "$holder" 2>/dev/null || true; sleep 1
fi

# kill -9 后不清 Singleton 软链会静默 exit 0（台账 restart-app-white-screen-zombie）
rm -f "$HOME/Library/Application Support/cross-border-sourcing-desktop/Singleton"* 2>/dev/null || true

# ELECTRON_RUN_AS_NODE 会让 electron 降为纯 Node，主进程加载即 app undefined 崩溃
# YANDU_CDP_PORT 可选：验收取证需要 CDP 时透传调试端口；macOS launchctl 分支默认 9225 便于活体验证
# macOS 默认经 launchctl bootstrap gui/$(id -u) 在 Aqua 会话直启 Electron 主进程：SSH Background 会话直启会导致钥匙串解密失败；
# 主进程由 launchd 直接托管（KeepAlive=false），避免 nohup 包装脚本退出后子进程被 launchd 回收。plist 落固定 ~/Library/Caches 目录，不进 /tmp。
if [ "$(uname -s)" = "Darwin" ] && [ "${YANDU_RESTART_NO_LAUNCHCTL:-}" != "1" ]; then
  unset ELECTRON_RUN_AS_NODE
  cdp_port="${YANDU_CDP_PORT:-9225}"
  repo_root=$(pwd -P)
  electron_bin=$(node -p "require('electron')")
  if [ -z "$electron_bin" ] || [ ! -x "$electron_bin" ]; then
    echo "[restart] 失败：解析不到可执行 Electron 二进制（$electron_bin）" >&2
    exit 1
  fi
  plist_file="$HOME/Library/Caches/yandu/com.yandu.devapp.plist"
  mkdir -p "$(dirname "$plist_file")" || exit 1
  esc_root=$(printf '%s' "$repo_root" | sed 's/&/\&amp;/g')
  esc_bin=$(printf '%s' "$electron_bin" | sed 's/&/\&amp;/g')
  esc_hot=$(printf '%s' "$hot_dir" | sed 's/&/\&amp;/g')
  cat > "$plist_file" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>com.yandu.devapp</string>
  <key>WorkingDirectory</key><string>${esc_root}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    <key>LANG</key><string>zh_CN.UTF-8</string>
    <key>YANDU_HOT_DIR</key><string>${esc_hot}</string>
  </dict>
  <key>ProgramArguments</key>
  <array>
    <string>/usr/bin/env</string>
    <string>-u</string>
    <string>ELECTRON_RUN_AS_NODE</string>
    <string>${esc_bin}</string>
    <string>${esc_root}</string>
    <string>--remote-debugging-port=${cdp_port}</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><false/>
  <key>ProcessType</key><string>Interactive</string>
  <key>StandardOutPath</key><string>/tmp/yandu-dev-start.log</string>
  <key>StandardErrorPath</key><string>/tmp/yandu-dev-start.log</string>
</dict>
</plist>
PLIST
  launchctl bootout "gui/$(id -u)/com.yandu.devapp" 2>/dev/null || true
  rm -f /tmp/yandu-dev-start.log
  launchctl bootstrap "gui/$(id -u)" "$plist_file" || { echo "[restart] 失败：launchctl bootstrap 进入 Aqua 会话失败" >&2; exit 1; }
else
  env -u ELECTRON_RUN_AS_NODE nohup npm start -- ${YANDU_CDP_PORT:+--remote-debugging-port=${YANDU_CDP_PORT}} > /tmp/yandu-dev-start.log 2>&1 &
fi

pid=""
for _ in $(seq 1 30); do
  sleep 2
  pid=$(lsof -nP -i :$PORT -sTCP:LISTEN -t 2>/dev/null | head -1)
  [ -n "$pid" ] && break
done
if [ -z "$pid" ]; then
  echo "[restart] 失败：无进程持有端口 $PORT；日志尾部：" >&2
  tail -6 /tmp/yandu-dev-start.log >&2
  exit 1
fi

lstart=$(ps -o lstart= -p "$pid" | tr -s ' ')
mt=$(stat -f '%m' dist/main/main/main.js)
st=$(date -j -f '%a %b %d %H:%M:%S %Y' "$(echo "$lstart" | tr -s ' ')" +%s 2>/dev/null || echo 0)
if [ "$st" -le "$mt" ]; then
  echo "[restart] 失败：进程启动时间不早于构建产物（仍旧实例？）lstart=$lstart" >&2
  exit 1
fi

sleep 5 # 窗口揭示标记晚于端口监听数秒，避免误报
grep -q "main window revealed" /tmp/yandu-dev-start.log || echo "[restart] 警告：尚未见窗口揭示标记，请查看 /tmp/yandu-dev-start.log" >&2

# bootloader 优先加载 ~/yandu-hot 外置构建，dist 比它新并不会被加载；只看进程启动时间会放行
# 四天前同步过的陈旧热更新（改完代码实机跑的仍是旧主进程）。这里核对「实际加载的构建」= 本次构建。
stamp=$(node -e "try{process.stdout.write(String(JSON.parse(require('node:fs').readFileSync('dist/build-stamp.json','utf8')).builtAt))}catch{process.stdout.write('')}")
loaded=$(grep -E "\[hot\] (external build loaded|builtin build loaded)" /tmp/yandu-dev-start.log | tail -1)
if [ -z "$loaded" ]; then
  echo "[restart] 失败：日志没有 [hot] 构建加载标记，无法确认主进程来源" >&2; exit 1
fi
case "$loaded" in
  *"builtin build loaded"*)
    echo "[restart] 主进程加载内置构建（hot 目录不存在或已 disabled），dist 即最新" ;;
  *)
    hot_built=$(printf '%s' "$loaded" | sed 's/.*builtAt //; s/).*$//')
    if [ -z "$stamp" ]; then
      echo "[restart] 失败：dist/build-stamp.json 读不到构建戳，无法核对热更新构建" >&2; exit 1
    fi
    if [ "$hot_built" != "$stamp" ]; then
      echo "[restart] 失败：实机加载的是热更新旧构建 builtAt=$hot_built，本次构建是 $stamp；先跑 npm run hot:sync 再重启" >&2
      exit 1
    fi ;;
esac
echo "[restart] OK pid=$pid lstart=$lstart"
[ -f dist/build-stamp.json ] && cat dist/build-stamp.json || echo "[restart] 警告：dist/build-stamp.json 缺失（构建链未跑写戳步）" >&2
