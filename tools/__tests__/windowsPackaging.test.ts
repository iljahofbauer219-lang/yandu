import { createRequire } from 'node:module'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const root = path.join(__dirname, '..', '..')
const builderRequire = createRequire(realpathSync(path.join(root, 'node_modules', 'electron-builder', 'out', 'publish.js')))
const { load } = builderRequire('js-yaml')
const config = load(readFileSync(path.join(root, 'electron-builder.yml'), 'utf8'))

describe('Windows 平台依赖瘦身', () => {
  it('仅 Windows 排除 Darwin FFmpeg 与 Canvas，不影响 macOS 依赖', () => {
    expect(config.win.files).toContain('!**/node_modules/@ffmpeg-installer/darwin-*/**')
    expect(config.win.files).toContain('!**/node_modules/@napi-rs/canvas-darwin-*/**')
    expect(config.files).not.toContain('!**/node_modules/@ffmpeg-installer/darwin-*/**')
    expect(config.files).not.toContain('!**/node_modules/@napi-rs/canvas-darwin-*/**')
    expect(config.mac?.files ?? []).toContain('dist/**/*')
    expect(config.mac?.files ?? []).toContain('package.json')
    expect(config.mac?.files ?? []).toContain('!**/node_modules/@napi-rs/canvas-win32-x64-msvc/**')
  })

  it('不过滤 Windows x64 FFmpeg，视频运行时不得被误删', () => {
    expect(config.win.files.join('\n')).not.toContain('@ffmpeg-installer/win32-x64')
  })

  it('Windows x64 Canvas 是直接依赖且原生二进制真实存在，不停留在匹配器假阳性', () => {
    const packageJson = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
    expect(packageJson.dependencies['@napi-rs/canvas-win32-x64-msvc']).toBe('1.0.8')
    expect(existsSync(path.join(root, 'node_modules/@napi-rs/canvas-win32-x64-msvc/skia.win32-x64-msvc.node'))).toBe(true)
  })

  it('真实 app-builder 文件匹配器排除 macOS 运行依赖并保留 Windows 所需文件', async () => {
    const { getConfig } = builderRequire('app-builder-lib/out/util/config/config')
    const { getFileMatchers } = builderRequire('app-builder-lib/out/fileMatcher')
    const effective = await getConfig(root, null, null)
    const matcher = getFileMatchers(effective, 'files', path.join(root, 'release'), {
      defaultSrc: root,
      globalOutDir: path.join(root, 'release'),
      customBuildOptions: effective.win,
      macroExpander: (value: string) => value
    })[0]
    const filter = matcher.createFilter()
    const { getNodeModuleFileMatcher } = builderRequire('app-builder-lib/out/fileMatcher')
    const nodeModulesFilter = getNodeModuleFileMatcher(
      root,
      path.join(root, 'release'),
      (value: string) => value,
      effective.win,
      { config: effective, debugLogger: { isEnabled: () => false, add: () => undefined } }
    ).createFilter()
    const stat = { isDirectory: () => false }
    expect(nodeModulesFilter(path.join(root, 'node_modules/@ffmpeg-installer/darwin-x64/ffmpeg'), stat)).toBe(false)
    expect(nodeModulesFilter(path.join(root, 'node_modules/@napi-rs/canvas-darwin-x64/canvas.darwin-x64.node'), stat)).toBe(false)
    expect(nodeModulesFilter(path.join(root, 'node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'), stat)).toBe(true)
    expect(nodeModulesFilter(path.join(root, 'node_modules/@napi-rs/canvas-win32-x64-msvc/skia.win32-x64-msvc.node'), stat)).toBe(true)
    expect(filter(path.join(root, 'tools/realshift/.venv/bin/python3'), stat)).toBe(false)
    expect(filter(path.join(root, 'tools/realshift/worker.py'), stat)).toBe(false)

    const extraResourceFilters = getFileMatchers(effective, 'extraResources', path.join(root, 'release'), {
      defaultSrc: root,
      globalOutDir: path.join(root, 'release'),
      customBuildOptions: effective.win,
      macroExpander: (value: string) => value
    }).map((item: { createFilter: () => (file: string, stat: unknown) => boolean }) => item.createFilter())
    const includedAsExtraResource = (file: string) => extraResourceFilters.some((item: (file: string, stat: unknown) => boolean) => item(file, stat))
    expect(includedAsExtraResource(path.join(root, 'tools/realshift/worker.py'))).toBe(true)
    expect(includedAsExtraResource(path.join(root, 'tools/realshift/.venv/bin/python3'))).toBe(false)
  })

  it('Windows 白名单不得把运行时缓存、源码、文档与本地数据库打进安装包', async () => {
    const { getConfig } = builderRequire('app-builder-lib/out/util/config/config')
    const { getFileMatchers } = builderRequire('app-builder-lib/out/fileMatcher')
    const effective = await getConfig(root, null, null)
    const matcher = getFileMatchers(effective, 'files', path.join(root, 'release'), {
      defaultSrc: root,
      globalOutDir: path.join(root, 'release'),
      customBuildOptions: effective.win,
      macroExpander: (value: string) => value
    })[0]
    const filter = matcher.createFilter()
    const stat = { isDirectory: () => false }
    expect(filter(path.join(root, '.cache/electron-v43.1.0-win32-x64.zip'), stat)).toBe(false)
    expect(filter(path.join(root, '.cache/electron-win32-x64/electron.exe'), stat)).toBe(false)
    expect(filter(path.join(root, 'src/main/main.ts'), stat)).toBe(false)
    expect(filter(path.join(root, 'server/src/index.ts'), stat)).toBe(false)
    expect(filter(path.join(root, 'docs/安装指南.md'), stat)).toBe(false)
    expect(filter(path.join(root, 'artifacts/collector-verified-screen.png'), stat)).toBe(false)
    expect(filter(path.join(root, 'sourcing-data.sqlite'), stat)).toBe(false)
    expect(filter(path.join(root, '.env'), stat)).toBe(false)
    expect(filter(path.join(root, 'dist/main/main.js'), stat)).toBe(true)
    expect(filter(path.join(root, 'package.json'), stat)).toBe(true)
  })
})
