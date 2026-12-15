import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 方案 B（用户 2026-12-15 追加）：原图转存成功后，App 必须把自己持有的原图集合换成转存地址——
 * 面板回写不了 props.sourceImages，只有 App 能换。地址一换，按地址保存的已确定选区、角色标注、
 * 参考图勾选、手动标注必须同一批次一起搬，否则重载后按新地址过滤会把这些图直接过滤掉；
 * 合规事实（尺寸/视觉审核/图文页图集）仍按原地址取，不能因为换了地址就丢事实。
 * 本守卫只钉 App 侧接线：纯函数行为见 ebayImageSourceRemap.test.ts，面板回传行为见 EbayImageStagePanel.recovery.test.tsx。
 */
const app = readFileSync(resolve(__dirname, '../App.tsx'), 'utf8')
const panel = readFileSync(resolve(__dirname, '../EbayImageStagePanel.tsx'), 'utf8')
const handlerStart = app.indexOf('const applyStoredSourceUrls=(pairs:StoredSourceUrlPair[])=>{')
const handlerEnd = app.indexOf('// 「02 选择原图」初始化')
const handler = handlerStart >= 0 && handlerEnd > handlerStart ? app.slice(handlerStart, handlerEnd) : ''

describe('原图转存地址回写到 App 原图集合', () => {
  it('转存地址映射按商品持久化，重启后仍生效', () => {
    expect(app).toContain("const ebayStoredSourceUrlKey=(listingId:string)=>scopedStorageKey('ebay-image-source-stored:v1',listingId)")
    expect(app).toContain('function readEbayStoredSourceUrls(listingId:string):Record<string,string>')
    expect(app).toContain('function saveEbayStoredSourceUrls(listingId:string,remap:Record<string,string>)')
    expect(app).toContain('setStoredSourceUrls(selectedListing?readEbayStoredSourceUrls(selectedListing.listingId):{})')
  })

  it('原图集合派生时就换成转存地址，imageUrls＋imageUrl 去重口径不变', () => {
    expect(app).toContain('const remapStoredSourceUrl=(url:string)=>storedSourceUrls[url]||url')
    expect(app).toContain('const selectedSourceImagesRaw=selectedListing?[...(selectedListing.imageUrls||[]).map(remapStoredSourceUrl),remapStoredSourceUrl(selectedListing.imageUrl)].filter((value,index,array)=>value&&array.indexOf(value)===index):[]')
  })

  it('回写时同一批次迁移选区、角色、参考图与手动标注并落盘，不清空已生成的图片工作流', () => {
    expect(handlerStart).toBeGreaterThan(-1)
    expect(handlerEnd).toBeGreaterThan(handlerStart)
    expect(handler).toContain('const {remap,applied}=mergeStoredSourceUrls(rawUrls,pairs,storedSourceUrls)')
    expect(handler).toContain('if(!applied)return')
    expect(handler).toContain('saveEbayStoredSourceUrls(listingId,remap)')
    expect(handler).toContain('saveEbayImageSourceCuration(listingId,swapCurationKeys(readEbayImageSourceCuration(listingId),remap))')
    expect(handler).toContain('saveEbaySourceSelection(listingId,swap(savedSelection))')
    expect(handler).toContain('saveEbayImageReferenceSelection(listingId,swap(readEbayImageReferenceSelection(listingId)))')
    expect(handler).toContain('saveEbayImageSourceTouched(listingId,new Set(swap([...readEbayImageSourceTouched(listingId)])))')
    expect(handler).toContain('setStoredSourceUrls(remap)')
    expect(handler).toContain('setImageSourceCuration(current=>swapCurationKeys(current,remap))')
    expect(handler).toContain('setSourceDraftSelection(swap)')
    expect(handler).toContain('setConfirmedSourceSelection(current=>current?swap(current):null)')
    expect(handler).toContain('setSelectedReferenceUrls(swap)')
    // 换的是同一张图的地址，不是换图：绝不能因此清空已生成的图片工作流
    expect(handler).not.toContain('clearImageWorkflowForSourceChange')
  })

  it('合规事实仍按原地址取，面板看到的是转存后地址', () => {
    expect(app).toContain('sourceChecks={buildSourceComplianceChecks(activeImageSourceEntries.map(entry=>({url:originalSourceUrl(entry.url,storedSourceUrls),role:entry.role})), selectedLocalProduct?.snapshot.media||[], imageVisualReport, selectedPalletDownload?.imageAssets).map((check,index)=>({...check,url:activeImageSourceEntries[index].url}))}')
  })

  it('面板把原图转存结果回传给持有原图列表的一方', () => {
    expect(app).toContain('onAssetsStored={(items)=>applyStoredSourceUrls(items)}')
    expect(panel).toContain('onAssetsStored?: (items: Array<{ sourceUrl: string; url: string }>) => void')
    expect(panel).toContain('if (stored.length) props.onAssetsStored?.(stored.map(item => ({ sourceUrl: item.sourceUrl, url: item.url })))')
  })
})
