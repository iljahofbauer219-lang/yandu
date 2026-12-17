import { readFileSync } from 'node:fs'
import path from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-11-19 截图红框）：AI跨境流程＝本地产品→AI优化→优品仓库→线上发布→线上产品，
 * 每产品逐环节顺序、过环节即移入下一环节且本环节不再存在。
 * 线上发布定时列表只列「远端核实成功＋本地行＋未打回同 listingId 草稿＋非 listing」的产品；
 * 打回本地/纯本地产品不得出现；离阶段产品清 enabled，due 加成员守卫双保险。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')

describe('线上发布环节互斥 · 候选与调度', () => {
  it('scheduledCandidates 只接纳远端核实成功的同源草稿；优品按核验落定切换证据让位与真相', () => {
    const candidates = app.match(/  const publishDraftsReady=[\s\S]*?\n  \}\):\[\]/)?.[0]
    const premium = app.match(/  const premiumStageDrafts=[^\n]+/)?.[0]
    expect(candidates).toBeTruthy()
    expect(premium).toBeTruthy()
    expect(app).toContain('const rows=await window.desktop.ebay.verifyPublishDrafts(storeId)')
    expect(app).toContain("setPublishDraftVerification({storeId,inputKey:publishDraftInputKey,status:'ready',rows,error:''})")
    expect(app).toContain('setPublishDraftVerification(current=>failEbayPublishDraftCheck(current,{storeId,inputKey:publishDraftInputKey},error))')
    const localProducts = [
      { id: 'local', listingId: 'source', publishRef: { kind: 'draft', id: 'stale' }, draftSavedAt: '2026-12-01' },
      { id: 'published', listingId: 'published', publishRef: { kind: 'listing', id: '123456' } },
      { id: 'returned', listingId: 'returned' },
      { id: 'plain', listingId: 'plain' },
    ]
    const optimizationDrafts = [
      { listing: { listingId: 'source' } },
      { listing: { listingId: 'published' }, publishRef: { kind: 'listing' } },
      { listing: { listingId: 'returned' }, returnedAt: '2026-12-01' },
      { listing: { listingId: 'premiumOnly' } },
    ]
    const ref = { kind: 'draft', id: 'remote', url: 'https://www.ebay.com/lstng?draftId=remote' }
    const rows = localProducts.map(product => ({ localProductId: product.id, ref }))
    const evaluate = (status: string, verifiedRows = rows, storeId = 'store', inputKey = 'current') => runInNewContext(
      `${candidates};\n${premium};\n({ scheduledCandidates, premiumStageDrafts })`,
      { localProducts, localProductsReady: true, optimizationDrafts, activeStore: { id: 'store' }, publishDraftInputKey: 'current', publishDraftVerification: { storeId, inputKey, status, rows: verifiedRows } },
    )
    // 2026-12-15 用户拍板：只有真正进了 eBay 后台（线上发布当前列出）才从优品仓库消失；
    // 核验未落定（进行中/结果过期/别的店铺）期间按「本地行已进过 eBay 后台」的证据让位防闪现，
    // 落定（读成功或读失败）后一律以真相为准：后台查不到就回优品仓库，不动任何数据。
    for (const result of [evaluate('checking'), evaluate('ready', rows, 'other-store'), evaluate('ready', rows, 'store', 'stale')]) {
      expect(result.scheduledCandidates).toEqual([])
      expect(result.premiumStageDrafts).toEqual([optimizationDrafts[3]])
    }
    for (const result of [evaluate('failed'), evaluate('ready', [])]) {
      expect(result.scheduledCandidates).toEqual([])
      expect(result.premiumStageDrafts).toEqual([optimizationDrafts[0], optimizationDrafts[3]])
    }
    const verified = evaluate('ready')
    expect(verified.scheduledCandidates).toEqual([{ ...localProducts[0], publishRef: ref }])
    expect(verified.premiumStageDrafts).toEqual([optimizationDrafts[3]])
  })
  it('due effect 成员守卫：无未打回同源草稿不到点执行', () => {
    const mainSrc = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
    const seg = mainSrc.split('dueScheduledPublish(map,')[1]?.split('},15000)')[0] ?? ''
    expect(seg).toContain("if(!database.getEbayOptimizationDrafts(product.storeId).some(draft=>!draft.returnedAt&&draft.listing.listingId===product.listingId))continue")
    expect(mainSrc).toContain('startEbayBackgroundScheduler()')
  })
  it('离阶段残留 enabled 清理 effect（批次分配不被幽灵条目占用）', () => {
    expect(app).toContain('const stale=Object.keys(cur).filter(id=>cur[id]?.enabled&&!ids.has(id))')
    expect(app).toContain('for(const id of stale)next[id]={...next[id],enabled:false};writeScheduledPublish(next)},[scheduledCandidates])')
  })
  it('打回本地同步清该产品 enabled', () => {
    const seg = app.split('const sendPremiumBackToLocal=async(draft:EbayOptimizationDraft)=>{')[1]?.split('\n  const openOptimizedVersion')[0] ?? ''
    expect(seg).toContain('const seeded=await window.desktop.ebay.seedLocalProductFromPremium(')
    expect(seg).toContain('const entry0=baseMap[seeded.id];if(entry0?.enabled)writeScheduledPublish({...baseMap,[seeded.id]:{...entry0,enabled:false}})')
  })
})

describe('线上发布环节互斥 · 表头与 chip 同源', () => {
  it('全选自动发布按候选列表判满选与施加', () => {
    expect(app).toContain("className={scheduledCandidates.length&&scheduledCandidates.every(p=>scheduledPublish[p.id]?.enabled)?'primary':''}")
    expect(app).toContain('applyScheduleConfigToAll(scheduledPublish,scheduledCandidates.map(p=>p.id)')
  })
  it('chip 批次分配只统计候选内 enabled（单设产品有自己的时间设置，不占全店批次名额）', () => {
    expect(app).toContain('allocateBatches(scheduledCandidates.filter(p=>scheduledPublish[p.id]?.enabled&&!scheduledPublish[p.id]?.ownPlan).map(p=>p.id)')
    expect(app).not.toContain('allocateBatches(localProducts.filter(p=>scheduledPublish[p.id]?.enabled)')
  })
})