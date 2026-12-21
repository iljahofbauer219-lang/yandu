import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// 守卫：hot:sync 必须把 workspace 链接依赖随外置目录携带。
// 打包 asar 的扁平 node_modules 不含 workspace 包（如 @sourcing/candidate-domain），
// 外置目录若不自带，旧 bootloader 的回退解析会无限递归爆栈（2026-12-21 实测 RangeError 弹窗）。
const syncSource = fs.readFileSync(path.resolve(__dirname, '../../../../tools/sync-hot.mjs'), 'utf8')
const depsSource = fs.readFileSync(path.resolve(__dirname, '../../../../tools/hot-workspace-deps.mjs'), 'utf8')

describe('hot:sync workspace 依赖携带', () => {
  it('sync-hot 接线独立携带模块并指向 main-dist/node_modules', () => {
    expect(syncSource).toContain("from './hot-workspace-deps.mjs'")
    expect(syncSource).toContain("copyWorkspaceDeps(root, path.join(HOT, 'main-dist', 'node_modules')")
  })

  it('workspace 判定相对 node_modules 真实根（node_modules 整体符号链接不误判）', () => {
    expect(depsSource).toContain("fs.realpathSync(path.join(root, 'node_modules'))")
    expect(depsSource).toContain('nodeModulesReal + path.sep')
  })

  it('只拷 workspace 包的 package.json 与 dist', () => {
    expect(depsSource).toContain('fs.cpSync(real, dest')
    expect(depsSource).toContain("rel === 'package.json'")
    expect(depsSource).toContain("rel === 'dist'")
  })

  it('递归携带 workspace 包自身的 workspace 依赖', () => {
    expect(depsSource).toContain('walk(Object.keys(pkgJson.dependencies ?? {}))')
  })

  it('不改动整目录替换与构建戳口径', () => {
    expect(syncSource).toContain("fs.rmSync(path.join(HOT, dir), { recursive: true, force: true })")
    expect(syncSource).toContain("dist', 'build-stamp.json'")
  })
})