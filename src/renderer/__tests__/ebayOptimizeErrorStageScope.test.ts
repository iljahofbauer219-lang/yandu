import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')
const databaseSource = readFileSync('src/main/database/AppDatabase.ts', 'utf8')

const runSnippet = (pattern: RegExp, expression: string) => {
  const source = app.match(pattern)?.[0] || ''
  expect(source).not.toBe('')
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
  return runInNewContext(`${js}; ${expression}`, {})
}

const readEffectSlice = () => {
  const start = app.indexOf('window.desktop.ebay.titleStageDrafts(activeStore.id,selectedListing.listingId)')
  const blockStart = app.lastIndexOf('void Promise.all([', start)
  const marker = "}).catch(reason=>setEbayError(readableError(reason,'市场数据读取失败')))"
  const end = app.indexOf(marker, blockStart)
  return app.slice(blockStart, end + marker.length)
}

const imageInspectionSlice = () => {
  const anchor = app.indexOf('localProductImageVisualReport(selectedLocalProductId)')
  expect(anchor).toBeGreaterThan(-1)
  const start = app.lastIndexOf('useEffect(()=>', anchor)
  const end = app.indexOf('const complianceReport=', anchor)
  return app.slice(start, end)
}

describe('AI优化左栏红框报错：分环节归属隔离与中文根因', () => {
  it('readableError 把 SQLite 参数绑定英文错误洗成中文根因＋补救动作', () => {
    const message = runSnippet(
      /const readableError = [\s\S]*?\r?\n\}\r?\n/,
      "readableError(new Error(\"Error invoking remote method 'ebay:content-optimization:get': TypeError: Provided value cannot be bound to SQLite parameter 2.\"), '市场数据读取失败')"
    ) as string
    expect(message).not.toMatch(/SQLite|parameter\s+\d/i)
    expect(message).toMatch(/本地缓存/)
    expect(message).toMatch(/重试|重新进入/)
  })

  it('resolveOptimizeVisibleError 只放行当前环节的报错，跨环节报错不串显', () => {
    const visible = (text: string, scope: string | undefined, mode: string) =>
      runSnippet(/const resolveOptimizeVisibleError=[^\r\n]+\r?\n/, `resolveOptimizeVisibleError(${JSON.stringify(text)}, ${scope === undefined ? 'undefined' : JSON.stringify(scope)}, ${JSON.stringify(mode)})`)
    expect(visible('图片检查失败', 'image', 'title')).toBe('')
    expect(visible('图片检查失败', 'image', 'image')).toBe('图片检查失败')
    expect(visible('描述记录读取失败', 'content', 'content')).toBe('描述记录读取失败')
    expect(visible('描述记录读取失败', 'content', 'title')).toBe('')
    expect(visible('确认失败', '', 'pricing')).toBe('确认失败')
  })

  it('setEbayError 记录环节 scope，ebayInfoBoxes 渲染过滤后的 visibleEbayError', () => {
    expect(app).toContain('const ebayErrorScopeRef=useRef<Partial<Record<EbayWorkspaceTab,string>>>({})')
    expect(app).toContain('const setEbayError=(text:string,tab?:EbayWorkspaceTab,scope?:string)=>')
    expect(app).toContain("const visibleEbayError=activeTab==='optimize'?resolveOptimizeVisibleError(ebayError,ebayErrorScopeRef.current[activeTab],optimizeMode):ebayError")
    const start = app.indexOf('const ebayInfoBoxes=')
    const body = app.slice(start, app.indexOf('const ebayInfoInAside=', start))
    expect(body).toContain('{visibleEbayError&&!ebayFixedPresetOpen&&')
    expect(body).not.toContain('{ebayError&&!ebayFixedPresetOpen&&')
  })

  it('进页 Promise.all 各读取独立降级并写入所属环节 scope，单项失败不再拖垮标题草稿恢复', () => {
    const slice = readEffectSlice()
    expect(slice).toContain("}).catch(reason=>setEbayError(readableError(reason,'市场数据读取失败')))")
    expect(slice).toMatch(/contentOptimization\(activeStore\.id,selectedListing\.listingId\)\.catch\(reason=>\{if\(!cancelled\)reportStageReadError\('content',reason/)
    expect(slice).toMatch(/titleDecision\(activeStore\.id,selectedListing\.listingId\)\.catch\(reason=>\{if\(!cancelled\)reportStageReadError\('title',reason/)
  })

  it('自动图片检查过期竞态静默按新快照重检、错误只写 image 环节，且乐观锁本身不删除', () => {
    const slice = imageInspectionSlice()
    expect(slice).toContain('imageInspectionRunRef')
    expect(slice).toContain('isStaleSnapshotInspectionError')
    expect(slice).toContain('setImageInspectionRetryTick')
    expect(slice).toContain("'optimize','image'")
    expect(isStaleCheck('Error invoking remote method \'ebay:local-products:inspect-visual\': Error: 本地产品内容已变化，请按最新版本重新检查')).toBe(true)
    expect(isStaleCheck('视觉模型超时')).toBe(false)
    expect(databaseSource).toContain('current.latest_snapshot_id!==snapshot.id')
    expect(databaseSource).toContain('本地产品内容已变化，请按最新版本重新检查')
  })
})

const isStaleCheck = (message: string) =>
  runSnippet(/const isStaleSnapshotInspectionError=[^\r\n]+\r?\n/, `isStaleSnapshotInspectionError(new Error(${JSON.stringify(message)}))`)
