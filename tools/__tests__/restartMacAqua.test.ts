import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const restart = readFileSync(path.resolve(__dirname, '../restart-app.sh'), 'utf8')
const restartPs1 = readFileSync(path.resolve(__dirname, '../restart-app.ps1'), 'utf8')

describe('macOS 重启统一进入 gui Aqua 会话（防 SSH Background 会话钥匙串失效）', () => {
  it('Darwin 默认走 launchctl bootstrap gui/$(id -u)，可用 YANDU_RESTART_NO_LAUNCHCTL=1 回退旧直启', () => {
    expect(restart).toContain('[ "$(uname -s)" = "Darwin" ]')
    expect(restart).toContain('YANDU_RESTART_NO_LAUNCHCTL')
    expect(restart).toContain('launchctl bootstrap "gui/$(id -u)" "$plist_file"')
    expect(restart).toContain('launchctl bootout "gui/$(id -u)/com.yandu.devapp"')
  })

  it('plist 持久化在非 /tmp 固定目录，直接以 Electron 二进制为主进程且 KeepAlive=false、ProcessType=Interactive', () => {
    expect(restart).toContain('Library/Caches/yandu/com.yandu.devapp.plist')
    expect(restart).toContain('node -p "require(\'electron\')"')
    expect(restart).toContain('<key>KeepAlive</key><false/>')
    expect(restart).toContain('<key>ProcessType</key><string>Interactive</string>')
    expect(restart).toContain('<key>StandardOutPath</key><string>/tmp/yandu-dev-start.log</string>')
    expect(restart).toContain('<string>--remote-debugging-port=${cdp_port}</string>')
    expect(restart).toContain('cdp_port="${YANDU_CDP_PORT:-9225}"')
    expect(restart).toContain('hot_dir="${YANDU_HOT_DIR:-$HOME/yandu-hot}"')
    expect(restart).toContain('<key>YANDU_HOT_DIR</key><string>${esc_hot}</string>')
  })

  it('Aqua 引导放在热更来源守卫与清残锁之后，且保留原直启回退分支与同一套启动后验收', () => {
    const guardAt = restart.indexOf('src_file="$hot_dir/build-source.json"')
    const singletonAt = restart.indexOf('rm -f "$HOME/Library/Application Support/cross-border-sourcing-desktop/Singleton"*')
    const bootstrapAt = restart.indexOf('launchctl bootstrap "gui/$(id -u)" "$plist_file"')
    const verifyAt = restart.indexOf('main window revealed')
    expect(guardAt).toBeGreaterThan(-1)
    expect(bootstrapAt).toBeGreaterThan(singletonAt)
    expect(singletonAt).toBeGreaterThan(guardAt)
    expect(verifyAt).toBeGreaterThan(bootstrapAt)
    expect(restart).toContain('env -u ELECTRON_RUN_AS_NODE nohup npm start --')
  })
})

describe('tools/restart-app.ps1 正式入库脚本安全基线', () => {
  it('只杀本项目路径匹配的 electron，带端口与热更 builtAt 核验，不杀 Qoder', () => {
    expect(restartPs1).toContain('ExecutablePath -ieq $electron')
    expect(restartPs1).toContain('$port = 47823')
    expect(restartPs1).toContain('external build loaded builtAt=')
    expect(restartPs1).not.toMatch(/Name\s*=\s*['"]Qoder/i)
  })

  it('热更目录优先读进程 YANDU_HOT_DIR、回退用户级变量与 ~/yandu-hot，并透传给子 Electron', () => {
    expect(restartPs1).toContain("$env:YANDU_HOT_DIR")
    expect(restartPs1).toContain("[Environment]::GetEnvironmentVariable('YANDU_HOT_DIR', 'User')")
    expect(restartPs1).toContain("Join-Path $HOME 'yandu-hot'")
    expect(restartPs1).toContain("[Environment]::SetEnvironmentVariable('YANDU_HOT_DIR', $hotDir, 'Process')")
  })
})
