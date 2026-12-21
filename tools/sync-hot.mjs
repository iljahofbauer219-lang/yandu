/**
 * 热更新同步：构建最新 main/renderer 产物并拷贝到 ~/yandu-hot，重启 App 即生效（bootloader 外置加载）。
 * 用法：npm run hot:sync（构建+同步+清除 disabled 标记）；npm run hot:off [--purge]（写 disabled 标记回退内置 / 删除整个 hot 目录）。
 * 边界：Electron 版本、原生依赖或 bootloader 自身变更仍需一次全量 dist:mac 打包；本脚本只覆盖日常业务代码。
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const HOT = process.env.YANDU_HOT_DIR || path.join(os.homedir(), 'yandu-hot')
const args = process.argv.slice(2)

if (args.includes('--off')) {
  if (args.includes('--purge')) {
    fs.rmSync(HOT, { recursive: true, force: true })
    console.log(`[hot:off] 已删除 hot 目录 ${HOT}；重启 App 回退内置代码`)
  } else {
    fs.mkdirSync(HOT, { recursive: true })
    fs.writeFileSync(path.join(HOT, 'disabled'), new Date().toISOString())
    console.log(`[hot:off] 已写 disabled 标记 ${HOT}/disabled；重启 App 回退内置代码（hot:sync 可恢复）`)
  }
  process.exit(0)
}

const started = Date.now()
const build = spawnSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' })
if (build.status !== 0) {
  console.error('[hot:sync] 构建失败，未同步')
  process.exit(1)
}

// hot:sync 即启用：移除 disabled 标记后整目录替换，避免残留旧文件
fs.rmSync(path.join(HOT, 'disabled'), { force: true })
for (const dir of ['main-dist', 'renderer']) fs.rmSync(path.join(HOT, dir), { recursive: true, force: true })
fs.mkdirSync(HOT, { recursive: true })
fs.cpSync(path.join(root, 'dist', 'main'), path.join(HOT, 'main-dist'), { recursive: true })
fs.cpSync(path.join(root, 'dist', 'renderer'), path.join(HOT, 'renderer'), { recursive: true })
// workspace 链接依赖（如 @sourcing/candidate-domain）不在打包 asar 的扁平 node_modules 里，
// 外置目录必须自带其 package.json + dist，否则旧 bootloader 的回退解析会无限递归爆栈
const hotNodeModules = path.join(HOT, 'main-dist', 'node_modules')
const copyWorkspaceDeps = (names, seen = new Set()) => {
  for (const name of names) {
    if (seen.has(name)) continue
    seen.add(name)
    let real
    try { real = fs.realpathSync(path.join(root, 'node_modules', name)) } catch { continue }
    if (real.startsWith(path.join(root, 'node_modules') + path.sep)) continue
    const pkgJson = JSON.parse(fs.readFileSync(path.join(real, 'package.json'), 'utf8'))
    const dest = path.join(hotNodeModules, name)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.cpSync(real, dest, {
      recursive: true,
      filter: (src) => {
        const rel = path.relative(real, src)
        return rel === '' || rel === 'package.json' || rel === 'dist' || rel.startsWith('dist' + path.sep)
      },
    })
    console.log(`[hot:sync] 已随包携带 workspace 依赖 ${name}`)
    copyWorkspaceDeps(Object.keys(pkgJson.dependencies ?? {}), seen)
  }
}
copyWorkspaceDeps(Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).dependencies ?? {}))
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
// builtAt 必须沿用本次构建戳：restart-app.sh 用它比对「实际加载的构建」与 dist 构建，
// 若在这里写同步时刻，两份时间永远不等，陈旧热更新就能伪装成最新构建蒙过门禁。
let builtAt = new Date().toISOString()
try {
  builtAt = String(JSON.parse(fs.readFileSync(path.join(root, 'dist', 'build-stamp.json'), 'utf8')).builtAt ?? builtAt)
} catch {
  console.warn('[hot:sync] 警告：dist/build-stamp.json 缺失，version.json 只能记同步时刻（重启门禁将判为构建不一致）')
}
fs.writeFileSync(path.join(HOT, 'version.json'), JSON.stringify({ version: pkg.version, builtAt }, null, 2))
console.log(`[hot:sync] 完成，耗时 ${((Date.now() - started) / 1000).toFixed(1)}s → ${HOT}；重启 App 生效`)
