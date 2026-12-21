import fs from 'node:fs'
import path from 'node:path'

/**
 * 把 workspace 链接依赖的 package.json + dist 拷进外置热更目录的 node_modules。
 * 判定基准是 node_modules 的「真实根」：工作树的 node_modules 可能整体符号链接到主仓，
 * 若按字面 root/node_modules 比较，所有第三方包都会被误判成 workspace 包整包拷入。
 */
export function copyWorkspaceDeps(root, destNodeModules, log = () => {}) {
  let nodeModulesReal
  try {
    nodeModulesReal = fs.realpathSync(path.join(root, 'node_modules'))
  } catch {
    return
  }
  const seen = new Set()
  const walk = (names) => {
    for (const name of names) {
      if (seen.has(name)) continue
      seen.add(name)
      let real
      try {
        real = fs.realpathSync(path.join(root, 'node_modules', name))
      } catch {
        continue
      }
      if (real.startsWith(nodeModulesReal + path.sep)) continue
      const pkgJson = JSON.parse(fs.readFileSync(path.join(real, 'package.json'), 'utf8'))
      const dest = path.join(destNodeModules, name)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.cpSync(real, dest, {
        recursive: true,
        filter: (src) => {
          const rel = path.relative(real, src)
          return rel === '' || rel === 'package.json' || rel === 'dist' || rel.startsWith('dist' + path.sep)
        },
      })
      log(name)
      walk(Object.keys(pkgJson.dependencies ?? {}))
    }
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  walk(Object.keys(pkg.dependencies ?? {}))
}