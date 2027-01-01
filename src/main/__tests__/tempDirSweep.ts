import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/**
 * 测试临时目录的唯一清理出口：各测试文件手写 afterEach 漏了 14 个，且 it() 内部临时建的目录
 * 谁也覆盖不到，所以在 vitest 全局 teardown 里按前缀族统一清扫。清单外一律不动——
 * BlobRegistryFiles-* 属 Chromium 自己的 blob 仓库，删了会打断正在运行的浏览器/Electron。
 */
export const testTempDirFamilies = [
  'ai-assets-routes-',
  'ai-recovery-',
  'ai-rehost-',
  'appdb-',
  'ark-video-attach-',
  'article-crawler-test-',
  'banana-storage-',
  'ebay-media-',
  'ebay-owner-a-',
  'ebay-owner-a2-',
  'kb-guardian-',
  'mac-updater-cache-',
  'maxkb-',
  'my-pallet-sync-',
  'pp-storage-',
  'report-artifact-test-',
  'realshift-root-',
  'realshift-test-user-data',
  'yandu-advisor-test-',
  'yandu-boot-',
  'yandu-dev-rules-',
  'yandu-doc-e2e-'
]

export const sweepTestTempDirs = (root: string = os.tmpdir()): { removed: string[]; failed: string[] } => {
  const removed: string[] = []
  const failed: string[] = []
  let entries: fs.Dirent[] = []
  try {
    entries = fs.readdirSync(root, { withFileTypes: true })
  } catch {
    return { removed, failed }
  }
  for (const entry of entries) {
    if (!testTempDirFamilies.some(family => entry.name.startsWith(family))) continue
    try {
      fs.rmSync(path.join(root, entry.name), { recursive: true, force: true })
      removed.push(entry.name)
    } catch {
      failed.push(entry.name)
    }
  }
  return { removed, failed }
}

export const setup = (): void => {}

export const teardown = (): void => {
  const { removed, failed } = sweepTestTempDirs()
  if (removed.length === 0 && failed.length === 0) return
  console.log(`[temp-sweep] 清掉测试临时目录 ${removed.length} 个${failed.length > 0 ? `，${failed.length} 个删不掉：${failed.join(' ')}` : ''}`)
}
