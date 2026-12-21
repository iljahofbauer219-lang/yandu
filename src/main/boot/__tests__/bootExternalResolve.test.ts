import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import nodeModule, { createRequire } from 'node:module'
import { afterEach, describe, expect, it } from 'vitest'
import { installExternalResolveFallback } from '../boot'

// 真实 Node 解析语义下的行为测试：外置目录缺包时回退内置锚点，且回退不得重入被补丁的解析入口
//（旧实现用 createRequire(...).resolve 做回退，会再次走 Module._resolveFilename → 无限递归爆栈）
const makeFixture = () => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'yandu-boot-')))
  const builtinDir = path.join(dir, 'builtin')
  const externalDir = path.join(dir, 'external')
  fs.mkdirSync(path.join(builtinDir, 'node_modules', 'builtin-only'), { recursive: true })
  fs.writeFileSync(path.join(builtinDir, 'node_modules', 'builtin-only', 'package.json'), JSON.stringify({ name: 'builtin-only', version: '1.0.0', main: 'index.js' }))
  fs.writeFileSync(path.join(builtinDir, 'node_modules', 'builtin-only', 'index.js'), 'module.exports = 1')
  fs.writeFileSync(path.join(builtinDir, 'main.js'), 'module.exports = 0')
  fs.mkdirSync(externalDir, { recursive: true })
  fs.writeFileSync(path.join(externalDir, 'main.js'), 'module.exports = 0')
  return { dir, builtinDir, externalDir }
}

const moduleInternal = nodeModule as unknown as { _resolveFilename: (request: string, ...args: unknown[]) => string }
const originalResolve = moduleInternal._resolveFilename
afterEach(() => {
  moduleInternal._resolveFilename = originalResolve
})

describe('installExternalResolveFallback', () => {
  it('外置目录缺包时回退内置锚点解析成功', () => {
    const { builtinDir, externalDir } = makeFixture()
    installExternalResolveFallback(moduleInternal, builtinDir)
    const externalRequire = createRequire(path.join(externalDir, 'main.js'))
    expect(externalRequire.resolve('builtin-only')).toBe(path.join(builtinDir, 'node_modules', 'builtin-only', 'index.js'))
  })

  it('外置目录自带的包优先于内置锚点', () => {
    const { builtinDir, externalDir } = makeFixture()
    fs.mkdirSync(path.join(externalDir, 'node_modules', 'builtin-only'), { recursive: true })
    fs.writeFileSync(path.join(externalDir, 'node_modules', 'builtin-only', 'package.json'), JSON.stringify({ name: 'builtin-only', version: '2.0.0', main: 'index.js' }))
    fs.writeFileSync(path.join(externalDir, 'node_modules', 'builtin-only', 'index.js'), 'module.exports = 2')
    installExternalResolveFallback(moduleInternal, builtinDir)
    const externalRequire = createRequire(path.join(externalDir, 'main.js'))
    expect(externalRequire.resolve('builtin-only')).toBe(path.join(externalDir, 'node_modules', 'builtin-only', 'index.js'))
  })

  it('两边都解析不到时抛中文可读错误而不是栈溢出', () => {
    const { builtinDir, externalDir } = makeFixture()
    installExternalResolveFallback(moduleInternal, builtinDir)
    const externalRequire = createRequire(path.join(externalDir, 'main.js'))
    let message = ''
    try {
      externalRequire.resolve('nowhere-package')
    } catch (error) {
      message = (error as Error).message
    }
    expect(message).toContain('nowhere-package')
    expect(message).toContain('解析不到')
    expect(message).not.toContain('Maximum call stack size exceeded')
  })

  it('相对路径与 node: 内建解析失败时原样抛出，不走回退', () => {
    const { builtinDir, externalDir } = makeFixture()
    installExternalResolveFallback(moduleInternal, builtinDir)
    const externalRequire = createRequire(path.join(externalDir, 'main.js'))
    expect(() => externalRequire.resolve('./missing-relative')).toThrow(/Cannot find module/)
    expect(externalRequire.resolve('node:path')).toBe('node:path')
  })

  it('重复安装补丁不会叠加包裹导致递归', () => {
    const { builtinDir, externalDir } = makeFixture()
    installExternalResolveFallback(moduleInternal, builtinDir)
    installExternalResolveFallback(moduleInternal, builtinDir)
    const externalRequire = createRequire(path.join(externalDir, 'main.js'))
    expect(externalRequire.resolve('builtin-only')).toBe(path.join(builtinDir, 'node_modules', 'builtin-only', 'index.js'))
    expect(() => externalRequire.resolve('nowhere-package')).toThrow(/解析不到/)
  })
})