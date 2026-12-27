/**
 * 外置热更新目录约定（配套 tools/sync-hot.mjs）：
 * - HOT 根目录：环境变量 YANDU_HOT_DIR 或 ~/yandu-hot；
 * - main/preload 构建产物：<HOT>/main-dist/**（dist/main 整目录拷贝）；
 * - renderer 构建产物：<HOT>/renderer/**（dist/renderer 整目录拷贝）；
 * - <HOT>/disabled 标记文件存在时强制回退 asar 内置代码（排障用）。
 * 分发机器不存在该目录，自然走内置代码，OSS 正式更新通道零影响。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { resolveHotVersionGate, type HotVersionGateResult } from '../shared/hotVersionGate'

export function hotRoot(): string {
  return process.env.YANDU_HOT_DIR || path.join(os.homedir(), 'yandu-hot')
}

function installedBaselineVersion(): string {
  if (process.env.YANDU_INSTALLED_VERSION) return process.env.YANDU_INSTALLED_VERSION
  try {
    const electron = require('electron') as { app?: { getVersion?: () => string; getAppPath?: () => string } }
    const electronApp = electron.app
    const getVersion = electronApp && typeof electronApp.getVersion === 'function' ? electronApp.getVersion.bind(electronApp) : null
    const getAppPath = electronApp && typeof electronApp.getAppPath === 'function' ? electronApp.getAppPath.bind(electronApp) : null
    if (electronApp && getVersion) {
      try {
        const stamp = JSON.parse(fs.readFileSync(path.join(getAppPath ? getAppPath() : '', 'dist', 'build-stamp.json'), 'utf8')) as { version?: unknown }
        if (typeof stamp.version === 'string' && stamp.version.trim()) return stamp.version
      } catch { /* build-stamp.json 缺失回退 app.getVersion */ }
      return getVersion()
    }
  } catch { /* 非 Electron 环境 */ }
  return ''
}

export function evaluateHotGate(): HotVersionGateResult {
  try {
    const stamp = JSON.parse(fs.readFileSync(path.join(hotRoot(), 'version.json'), 'utf8')) as { version?: unknown } | null
    return resolveHotVersionGate(stamp?.version, installedBaselineVersion())
  } catch {
    return resolveHotVersionGate(undefined, installedBaselineVersion())
  }
}

let lastLoggedBlockReason = ''

export function hotEnabled(): boolean {
  if (fs.existsSync(path.join(hotRoot(), 'disabled'))) return false
  const gate = evaluateHotGate()
  if (!gate.allowed) {
    if (lastLoggedBlockReason !== gate.reason) {
      lastLoggedBlockReason = gate.reason
      console.log(`[hot] 已忽略外置热更包：${gate.reason}`)
    }
    return false
  }
  lastLoggedBlockReason = ''
  return true
}

/** 返回 HOT 目录下指定相对路径的文件（存在时），否则 null */
export function hotFile(...segments: string[]): string | null {
  if (!hotEnabled()) return null
  const candidate = path.join(hotRoot(), ...segments)
  return fs.existsSync(candidate) ? candidate : null
}
