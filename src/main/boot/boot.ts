/**
 * 热更新 bootloader：asar 主进程唯一入口（package.json main 指向本文件编译产物）。
 * 启动时优先加载外置热更新目录 ~/yandu-hot/main-dist 下的最新主进程构建；不存在则回退 asar 内置代码。
 * 本文件极薄且不参与日常开发：bootloader 自身、Electron 版本或原生依赖变更仍需一次全量 dist:mac 打包。
 */
import fs from 'node:fs'
import path from 'node:path'
import nodeModule from 'node:module'
import { hotFile, hotRoot } from '../hotPaths'

/**
 * 外置代码的第三方包解析回退：外部目录找不到时，锚定内置 main.js 所在目录做标准解析
 *（dev 形态锚定仓库 node_modules，打包形态锚定 asar 内扁平 node_modules；
 *  相对路径模块基于外部目录自身解析，整目录拷贝保证完整；electron / node: 内建不受影响）。
 * 导出供行为测试直接安装到真实 node:module 上验证。
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function installExternalResolveFallback(moduleInternal: any, builtinAnchorDir: string): void {
  const originalResolve = moduleInternal._resolveFilename
  moduleInternal._resolveFilename = function (request: string, ...args: unknown[]) {
    try {
      return originalResolve.call(this, request, ...args)
    } catch (error) {
      const isRelativeOrBuiltin = typeof request === 'string' && (request.startsWith('.') || path.isAbsolute(request) || request.startsWith('node:'))
      if (isRelativeOrBuiltin) throw error
      // 回退必须走未打补丁的 originalResolve：require.resolve 会再次进入本补丁，
      // 两边都解析不到时就是「回退→再失败→再回退」的无限递归（2026-12-21 实测爆栈弹窗）
      try {
        return originalResolve.call(this, request, null, false, { paths: [builtinAnchorDir] })
      } catch (fallbackError) {
        throw new Error(`外置热更代码依赖「${request}」，但外置目录与内置包都解析不到：请重新执行 hot:sync（会随包携带 workspace 依赖）或重新打包安装后再启动`, { cause: fallbackError })
      }
    }
  }
}

function boot(): void {
  const externalMain = hotFile('main-dist', 'main', 'main.js')
  if (externalMain) {
    installExternalResolveFallback(nodeModule, path.dirname(path.resolve(__dirname, '../main.js')))
    let builtAt = 'unknown'
    try {
      builtAt = String(JSON.parse(fs.readFileSync(path.join(hotRoot(), 'version.json'), 'utf8')).builtAt ?? 'unknown')
    } catch { /* version.json 缺失不阻断启动 */ }
    console.log(`[hot] external build loaded: ${externalMain} (builtAt ${builtAt})`)
    require(externalMain)
  } else {
    console.log('[hot] builtin build loaded')
    require('../main.js')
  }
}

// Electron 以应用入口加载本文件时 require.main 不等于本模块，只认 require.main 会静默不启动
if (typeof require !== 'undefined' && (require.main === module || process.versions.electron)) boot()