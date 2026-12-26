import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// 守卫：顶栏左区五段序 名称→用户名→版本→IP→时间；版本 chip 主显运行构建版本、悬停补安装基线；
// app:build-stamp payload 扩 running/installed/hot 三态，不新增 IPC 通道。
const app = fs.readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')
const main = fs.readFileSync(path.resolve(__dirname, '../../main/main.ts'), 'utf8')
const preload = fs.readFileSync(path.resolve(__dirname, '../../preload/preload.ts'), 'utf8')
const css = fs.readFileSync(path.resolve(__dirname, '../styles.css'), 'utf8')

const left = (() => {
  const start = app.indexOf('<div className="app-titlebar-left">')
  return app.slice(start, app.indexOf('<div className="app-titlebar-actions">', start))
})()

describe('顶栏左区五段序与版本 chip', () => {
  it('顺序为 名称→用户名→版本→IP→时间', () => {
    const iTitle = left.indexOf('app-titlebar-title')
    const iUser = left.indexOf('operator-chip')
    const iVersion = left.indexOf('version-chip')
    const iIp = left.indexOf('ip-chip')
    const iTime = left.indexOf('build-stamp')
    expect(iTitle).toBeGreaterThanOrEqual(0)
    expect(iTitle).toBeLessThan(iUser)
    expect(iUser).toBeLessThan(iVersion)
    expect(iVersion).toBeLessThan(iIp)
    expect(iIp).toBeLessThan(iTime)
  })

  it('版本 chip 主显运行版本，悬停含运行构建与安装基线', () => {
    expect(left).toContain('v{mainStamp.version}')
    expect(left).toContain('运行构建 v${mainStamp.version}')
    expect(left).toContain('安装基线 v${mainStamp.installedVersion}')
    expect(left).toContain('mainStamp.hot')
  })

  it('build-stamp payload 扩 installed/hot 字段且主进程读热更 version.json', () => {
    const handler = main.slice(main.indexOf("ipcMain.handle('app:build-stamp'"), main.indexOf("ipcMain.handle('app:check-update'"))
    expect(handler).toContain('installedVersion')
    expect(handler).toContain('installedBuiltAt')
    expect(handler).toContain('hotRoot()')
    expect(handler).toContain('hotEnabled()')
    expect(preload).toContain('installedVersion: string')
    expect(preload).toContain('hot: boolean')
  })

  it('版本 chip 有专属样式且左区可收缩不溢出', () => {
    expect(css).toContain('.version-chip {')
    expect(css).toContain('.app-titlebar-left { display:flex; align-items:center; gap:8px; margin-left:76px; min-width:0; }')
  })
})