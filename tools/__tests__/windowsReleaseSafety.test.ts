import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  feedBackupName,
  releaseArtifactProblems,
  remoteVerificationNames,
  verifyRemoteArtifacts,
  windowsFeedProblems
} from '../releaseKit.mjs'

const temporaryDirectories: string[] = []
function fixture() {
  const root = mkdtempSync(path.join(tmpdir(), 'yd-win-release-'))
  temporaryDirectories.push(root)
  return root
}
afterEach(() => {
  while (temporaryDirectories.length) rmSync(temporaryDirectories.pop()!, { recursive: true, force: true })
})

describe('Windows 发布硬门禁', () => {
  it('安装包存在但缺 blockmap 时拒绝发布', () => {
    const root = fixture()
    writeFileSync(path.join(root, 'YanduCrossBorder-Setup-1.0.27.exe'), 'installer')
    expect(releaseArtifactProblems('win', '1.0.27', root)).toEqual([
      '缺少 YanduCrossBorder-Setup-1.0.27.exe.blockmap'
    ])
  })

  it('blockmap 损坏或没有文件块时拒绝发布', () => {
    const root = fixture()
    writeFileSync(path.join(root, 'YanduCrossBorder-Setup-1.0.27.exe'), 'installer')
    const map = path.join(root, 'YanduCrossBorder-Setup-1.0.27.exe.blockmap')
    writeFileSync(map, 'not gzip')
    expect(releaseArtifactProblems('win', '1.0.27', root)[0]).toContain('无法解析')
    writeFileSync(map, gzipSync(JSON.stringify({ version: '2', files: [] })))
    expect(releaseArtifactProblems('win', '1.0.27', root)[0]).toContain('没有文件块')
    for (const files of [
      [{}],
      [{ name: 'file', offset: 0, checksums: ['abc'], sizes: [] }],
      [{ name: 'file', offset: 0, checksums: ['abc'], sizes: [8192, 8192] }]
    ]) {
      writeFileSync(map, gzipSync(JSON.stringify({ version: '2', files })))
      expect(releaseArtifactProblems('win', '1.0.27', root)[0]).toContain('文件块字段无效')
    }
  })
  it('真实 gzip 文件块可校验，其它平台不改变现有清单', () => {
    const root = fixture()
    writeFileSync(path.join(root, 'YanduCrossBorder-Setup-1.0.27.exe'), 'installer')
    writeFileSync(path.join(root, 'YanduCrossBorder-Setup-1.0.27.exe.blockmap'), gzipSync(JSON.stringify({
      version: '2', files: [{ name: 'app-64.7z', offset: 0, checksums: ['abc'], sizes: [1] }]
    })))
    expect(releaseArtifactProblems('win', '1.0.27', root)).toEqual([])
    expect(releaseArtifactProblems('mac', '1.0.27', root)).toEqual([])
  })

  it('旧更新清单按目标版本生成持久备份名', () => {
    expect(feedBackupName('latest.yml', '1.0.27')).toBe('/root/latest.yml.bak-1.0.27')
    expect(feedBackupName('latest-mac.yml', '1.0.27')).toBe('/root/latest-mac.yml.bak-1.0.27')
  })
})

describe('切换更新清单前的远端核验', () => {
  it('只比对已上传的安装包与索引，不拿线上旧清单比对本地新版清单', () => {
    expect(remoteVerificationNames([
      'YanduCrossBorder-Setup-1.0.27.exe',
      'YanduCrossBorder-Setup-1.0.27.exe.blockmap',
      'latest.yml'
    ])).toEqual([
      'YanduCrossBorder-Setup-1.0.27.exe',
      'YanduCrossBorder-Setup-1.0.27.exe.blockmap'
    ])
  })

  it('公网字节与本地安装包、索引完全相等才通过', async () => {
    const payloads = new Map([['app.exe', Buffer.from('installer')], ['app.exe.blockmap', Buffer.from('map')]])
    const calls: Array<{ url: string; range?: string }> = []
    const problems = await verifyRemoteArtifacts('https://updates.example/', [
      { name: 'app.exe', bytes: payloads.get('app.exe')! },
      { name: 'app.exe.blockmap', bytes: payloads.get('app.exe.blockmap')! }
    ], async (url, init) => {
      calls.push({ url, range: init?.headers?.Range })
      const name = url.split('/').pop()!
      if (init?.headers?.Range) return new Response(payloads.get(name)!.subarray(0, 16), { status: 206 })
      return new Response(payloads.get(name), { status: 200 })
    })
    expect(problems).toEqual([])
    expect(calls.map(call => call.range)).toEqual(['bytes=0-15', undefined, 'bytes=0-15', undefined])
  })

  it('完整包超过 120 秒但在 180 秒完成时仍应校验通过', async () => {
    vi.useFakeTimers()
    vi.spyOn(AbortSignal, 'timeout').mockImplementation(delay => {
      const controller = new AbortController()
      setTimeout(() => controller.abort(new DOMException('The operation timed out', 'TimeoutError')), delay)
      return controller.signal
    })
    try {
      const artifact = [{ name: 'app.exe', bytes: Buffer.from('installer') }]
      const verification = verifyRemoteArtifacts('https://updates.example/', artifact, async (_url, init) => {
        if (init?.headers?.Range) return new Response(artifact[0].bytes.subarray(0, 16), { status: 206 })
        return new Promise<Response>((resolve, reject) => {
          const timer = setTimeout(() => resolve(new Response(artifact[0].bytes)), 180_000)
          init?.signal?.addEventListener('abort', () => {
            clearTimeout(timer)
            reject(init.signal?.reason)
          }, { once: true })
        })
      })
      const assertion = expect(verification).resolves.toEqual([])
      await vi.advanceTimersByTimeAsync(180_001)
      await assertion
    } finally {
      vi.restoreAllMocks()
      vi.useRealTimers()
    }
  })

  it('分段下载不受支持时阻断切换，不完整下载或字节不一致也阻断', async () => {
    const artifact = [{ name: 'app.exe', bytes: Buffer.from('installer') }]
    expect(await verifyRemoteArtifacts('https://updates.example/', artifact, async () => new Response('full', { status: 200 })))
      .toEqual(['app.exe 不支持分段下载（期望 HTTP 206）'])
    expect(await verifyRemoteArtifacts('https://updates.example/', artifact, async (_url, init) => init?.headers?.Range
      ? new Response(Buffer.alloc(0), { status: 206 })
      : new Response('bad', { status: 200 })))
      .toEqual(['app.exe 分段响应长度不符'])
    expect(await verifyRemoteArtifacts('https://updates.example/', artifact, async (_url, init) => init?.headers?.Range
      ? new Response(Buffer.alloc(artifact[0].bytes.length), { status: 206 })
      : new Response('not installer', { status: 200 })))
      .toEqual(['app.exe 公网 SHA512 与本地不一致'])
  })
})

describe('Windows 更新清单与安装包绑定', () => {
  const name = 'YanduCrossBorder-Setup-1.0.27.exe'
  const bytes = Buffer.from('installer')
  const sha512 = createHash('sha512').update(bytes).digest('base64')
  const feed = ({ url = name, hash = sha512, size = bytes.length } = {}) => `version: 1.0.27
files:
  - url: ${url}
    sha512: ${hash}
    size: ${size}
path: ${url}
sha512: ${hash}
`

  it('清单 exe 条目、path、SHA512 和 size 与本地安装包一致才通过', () => {
    expect(windowsFeedProblems(feed(), '1.0.27', bytes)).toEqual([])
    expect(windowsFeedProblems(feed({ url: 'old.exe' }), '1.0.27', bytes)).toContain(`latest.yml 缺少 ${name} 的完整 sha512/size 条目`)
    expect(windowsFeedProblems(feed({ hash: 'bad' }), '1.0.27', bytes)).toContain(`latest.yml ${name} 的 sha512 与本地安装包不一致`)
    expect(windowsFeedProblems(feed({ size: bytes.length + 1 }), '1.0.27', bytes)).toContain(`latest.yml ${name} 的 size 与本地安装包不一致`)
    expect(windowsFeedProblems(feed().replace(/^path: .*$/m, 'path: old.exe'), '1.0.27', bytes)).toContain('latest.yml path/sha512 与本次安装包不一致')
  })
})

describe('预览模式', () => {
  it('--bump 只计算新版本，不改 package.json', () => {
    const root = fixture()
    mkdirSync(path.join(root, 'tools'))
    const sourceRoot = path.join(__dirname, '..', '..')
    for (const name of ['publish-release.mjs', 'releaseKit.mjs']) {
      writeFileSync(path.join(root, 'tools', name), readFileSync(path.join(sourceRoot, 'tools', name)))
    }
    const raw = '{\n  "version": "1.0.26"\n}\n'
    writeFileSync(path.join(root, 'package.json'), raw)
    execFileSync(process.execPath, [path.join(root, 'tools', 'publish-release.mjs'), '--bump=patch', '--platform=win'], {
      cwd: root, timeout: 30_000, stdio: 'pipe'
    })
    expect(readFileSync(path.join(root, 'package.json'), 'utf8')).toBe(raw)
  }, 35_000)
})
