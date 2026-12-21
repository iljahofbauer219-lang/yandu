import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// 守卫：hot:sync 必须把 workspace 链接依赖随外置目录携带。
// 打包 asar 的扁平 node_modules 不含 workspace 包（如 @sourcing/candidate-domain），
// 外置目录若不自带，旧 bootloader 的回退解析会无限递归爆栈（2026-12-21 实测 RangeError 弹窗）。
const source = fs.readFileSync(path.resolve(__dirname, '../../../../tools/sync-hot.mjs'), 'utf8')

describe('hot:sync workspace 依赖携带', () => {
  it('识别 node_modules 里指向仓库外的 workspace 链接', () => {
    expect(source).toContain('fs.realpathSync(')
    expect(source).toContain("path.join(root, 'node_modules'")
  })

  it('把 workspace 包的 package.json 与 dist 拷进 main-dist/node_modules', () => {
    expect(source).toContain("path.join(HOT, 'main-dist', 'node_modules')")
    expect(source).toContain('fs.cpSync(real, dest')
    expect(source).toContain("rel === 'package.json'")
    expect(source).toContain("rel === 'dist'")
  })

  it('递归携带 workspace 包自身的 workspace 依赖', () => {
    expect(source).toContain('copyWorkspaceDeps(')
    expect(source).toContain('pkgJson.dependencies')
  })

  it('不改动整目录替换与构建戳口径', () => {
    expect(source).toContain("fs.rmSync(path.join(HOT, dir), { recursive: true, force: true })")
    expect(source).toContain("dist', 'build-stamp.json'")
  })
})