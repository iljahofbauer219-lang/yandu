import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

// 行为测试：workspace 判定必须相对 node_modules 的「真实根」，
// 否则 node_modules 本身是符号链接的工作树里所有第三方包都会被误判成 workspace 包整包拷进热更目录
let copyWorkspaceDeps: (root: string, destNodeModules: string, log?: (name: string) => void) => void
beforeAll(async () => {
  ({ copyWorkspaceDeps } = await import('../../../../tools/hot-workspace-deps.mjs'))
})
const makeFixture = (symlinkedNodeModules: boolean) => {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'yandu-boot-')))
  const root = path.join(base, 'repo')
  const store = path.join(base, 'store')
  const workspacePkg = path.join(base, 'packages', 'ws-link')
  fs.mkdirSync(path.join(store, 'flat-dep'), { recursive: true })
  fs.writeFileSync(path.join(store, 'flat-dep', 'package.json'), JSON.stringify({ name: 'flat-dep', version: '1.0.0', main: 'index.js' }))
  fs.writeFileSync(path.join(store, 'flat-dep', 'index.js'), 'module.exports = 1')
  fs.mkdirSync(path.join(workspacePkg, 'dist'), { recursive: true })
  fs.writeFileSync(path.join(workspacePkg, 'package.json'), JSON.stringify({ name: 'ws-link', version: '0.0.0', main: 'dist/index.js' }))
  fs.writeFileSync(path.join(workspacePkg, 'dist', 'index.js'), 'module.exports = 2')
  fs.mkdirSync(root, { recursive: true })
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'fixture', dependencies: { 'flat-dep': '1.0.0', 'ws-link': '0.0.0' } }))
  if (symlinkedNodeModules) {
    fs.mkdirSync(path.join(store, 'ws-link'), { recursive: true })
    fs.rmSync(path.join(store, 'ws-link'), { recursive: true })
    fs.symlinkSync(workspacePkg, path.join(store, 'ws-link'), 'dir')
    fs.symlinkSync(store, path.join(root, 'node_modules'), 'dir')
  } else {
    fs.mkdirSync(path.join(root, 'node_modules'), { recursive: true })
    fs.cpSync(path.join(store, 'flat-dep'), path.join(root, 'node_modules', 'flat-dep'), { recursive: true })
    fs.symlinkSync(workspacePkg, path.join(root, 'node_modules', 'ws-link'), 'dir')
  }
  return { root, dest: path.join(base, 'hot', 'main-dist', 'node_modules') }
}

describe('copyWorkspaceDeps', () => {
  it('node_modules 为符号链接时只携带 workspace 包，不整包拷第三方依赖', () => {
    const { root, dest } = makeFixture(true)
    copyWorkspaceDeps(root, dest)
    expect(fs.existsSync(path.join(dest, 'ws-link', 'dist', 'index.js'))).toBe(true)
    expect(fs.existsSync(path.join(dest, 'ws-link', 'package.json'))).toBe(true)
    expect(fs.existsSync(path.join(dest, 'flat-dep'))).toBe(false)
  })

  it('node_modules 为真实目录时同样只携带 workspace 包', () => {
    const { root, dest } = makeFixture(false)
    copyWorkspaceDeps(root, dest)
    expect(fs.existsSync(path.join(dest, 'ws-link', 'dist', 'index.js'))).toBe(true)
    expect(fs.existsSync(path.join(dest, 'flat-dep'))).toBe(false)
  })

  it('只拷 package.json 与 dist，不拷 workspace 包源码与测试', () => {
    const { root, dest } = makeFixture(false)
    fs.mkdirSync(path.join(root, '..', 'packages', 'ws-link', 'src'), { recursive: true })
    fs.writeFileSync(path.join(root, '..', 'packages', 'ws-link', 'src', 'index.ts'), 'export {}')
    copyWorkspaceDeps(root, dest)
    expect(fs.existsSync(path.join(dest, 'ws-link', 'src'))).toBe(false)
  })

  it('node_modules 缺失时静默跳过不抛错', () => {
    const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'yandu-boot-')))
    fs.writeFileSync(path.join(base, 'package.json'), JSON.stringify({ dependencies: { a: '1' } }))
    expect(() => copyWorkspaceDeps(base, path.join(base, 'dest'))).not.toThrow()
  })
})