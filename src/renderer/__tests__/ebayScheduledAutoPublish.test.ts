import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 自动发布到点链（2026-11-17 用户拍板）：按各产品时间设置到点，对 publishRef 对应的 eBay 草稿
 * 执行远端核实→开真实草稿→标题健康门→最终「刊登」真正上架（跳过重填，无需逐次二次确认）。
 * 仅调度自动发布路径点最终提交；手动发布只开草稿续作页，不点最终提交。标题不符/草稿已删→中止不新建顶替。
 * 全选自动发布＝全部 enabled 并套用统一时间配置。
 */
const ws = readFileSync(path.resolve(process.cwd(), 'src/main/browser/BrowserWorkspace.ts'), 'utf8')
const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
const preload = readFileSync(path.resolve(process.cwd(), 'src/preload/preload.ts'), 'utf8')
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const run = readFileSync(path.resolve(process.cwd(), 'src/shared/scheduledPublishRun.ts'), 'utf8')

describe('自动发布 · 主进程最终刊登与标题读回', () => {
  it('publishEbayCurrentListing 只点最终刊登/Submit，排除保存草稿/预览', () => {
    expect(ws).toContain('async publishEbayCurrentListing(')
    expect(ws).toContain('/^(刊登|List item|List your item|Submit|发布)$/i')
    expect(ws).toContain('!/保存草稿|预览|Save draft|Preview/i')
  })
  it('readEbayCurrentTitle 读回草稿标题供健康门', () => {
    expect(ws).toContain('async readEbayCurrentTitle(')
    expect(ws).toContain('input[name="title"]')
  })
  it('main/preload 暴露 publish-current-listing 与 read-current-draft-title', () => {
    expect(main).toContain("ipcMain.handle('ebay:publish-current-listing'")
    expect(main).toContain("ipcMain.handle('ebay:read-current-draft-title'")
    expect(preload).toContain('publishCurrentListing:')
    expect(preload).toContain('readCurrentDraftTitle:')
  })
})

describe('自动发布 · 调度到点链与全选', () => {
  const seg = main.slice(main.indexOf('function startEbayBackgroundScheduler()'), main.indexOf('function startEbayBackgroundScheduler()') + 6000)
  it('到点链远端核实→开真实草稿→标题门→最终刊登，跳过填写且不自动新建', () => {
    expect(seg).toContain('const savedDraft=true')
    expect(seg).toContain('skipFill:savedDraft')
    expect(seg).toContain('const verified=await verifyStorePublishDrafts(cfg.storeId)')
    expect(main).toContain('const verified=await verifyEbayPublishDrafts(products,async()=>read)')
    expect(seg).toContain('const ref=verified.find(row=>row.localProductId===id)?.ref')
    expect(seg).toContain("if(!ref)throw new Error('eBay 后台没有该商品对应的草稿")
    expect(seg.indexOf('if(!ref)throw')).toBeLessThan(seg.indexOf('openEbaySavedDraftForRun('))
    expect(seg).not.toContain('prepareLocalProductRevisionInternal(id)')
    expect(run).toContain('if(!deps.skipFill){await deps.fillAuto();guard();await deps.fillFixed();guard()}')
    expect(run).toContain('refDeleted')
    expect(seg).toContain('readEbayCurrentTitle(runTabId||undefined)')
    expect(seg).toContain("fillCurrentTabInternal(id,'auto'")
    expect(seg).toContain("fillCurrentTabInternal(id,'fixed'")
    expect(seg).toContain('publishCurrentListingInternal(id,runTabId||undefined)')
    expect(seg.indexOf("fillCurrentTabInternal(id,'auto'")).toBeLessThan(seg.indexOf("fillCurrentTabInternal(id,'fixed'"))
    expect(seg.indexOf("fillCurrentTabInternal(id,'fixed'")).toBeLessThan(seg.indexOf('publishCurrentListingInternal(id,runTabId||undefined)'))
  })
  it('标题不符中止且不点刊登（门在 publish 之前）', () => {
    expect(seg.indexOf('readEbayCurrentTitle(runTabId||undefined)')).toBeLessThan(seg.indexOf('publishCurrentListingInternal(id,runTabId||undefined)'))
    expect(run).toContain('草稿标题与本地不符')
    expect(run.indexOf('readDraftTitle()')).toBeLessThan(run.indexOf('deps.publish()'))
  })
  it('全选自动发布＝另弹时间设置，确认后当前全部候选 enabled（时间配置为店铺级批次计划）', () => {
    const head = app.split('全选自动发布</button>')[0]?.split('ebay-scheduled-head-actions')[1] ?? ''
    expect(head, '表头按钮只开弹窗').toContain("setScheduleScope({kind:'select'})")
    const confirm = app.split('const confirmSelectSchedule=')[1]?.split('\n')[0] ?? ''
    expect(confirm, '确认才套用到当前全部候选并全部启用').toContain('applyScheduleConfigToAll(scheduledPublish,scheduledCandidates.map(p=>p.id)')
    expect(confirm).toContain('enabled:true')
    expect(main).toContain('dueScheduledPublish(map,new Date().toISOString(),plan)')
  })
})

const sched = readFileSync(path.resolve(process.cwd(), 'src/shared/ebayScheduledPublish.ts'), 'utf8')

describe('自动发布 · chip 状态机与 once 到点放行', () => {
  it('确认新计划（含 custom）与行内开关清除失败+跳过留痕，chip 回到 waiting 显示下次北京时间', () => {
    expect(sched, '清运行留痕纯函数').toContain('export const clearScheduleRunTraces')
    expect(app, '确认弹窗两分支都清留痕').toContain('clearScheduleRunTraces(applyScheduleConfigToAll(')
    expect(app.split('clearScheduleRunTraces(applyScheduleConfigToAll(').length - 1, '时间设置两分支＋全选两分支各一处').toBe(4)
    expect(app, '行内开关清留痕').toContain('clearScheduleRunTraces(toggleScheduledPublish(')
    expect(sched, '状态优先级 failed>skipped>waiting>idle 不变').toMatch(/lastFailedAt\) return 'failed'[\s\S]*lastSkippedAt\) return 'skipped'[\s\S]*enabled\) return 'waiting'/)
    expect(sched, 'once 的下次时间用 at').toContain("instant = new Date(opts.at || '').getTime()")
  })
  it('到点一律执行：有草稿开既有草稿+直接刊登，不再按模式跳过', () => {
    expect(main, '已草稿不再按模式跳过（主进程）').not.toContain("if(product.draftSavedAt&&entry?.mode!=='once'){")
    expect(main, '有草稿走轻量开草稿链路').toContain('openEbaySavedDraftForRun(`ebay:${cfg.storeId}`,ref.id,ref.url)')
  })
  it('确认新计划即启用（跳过分支曾置 enabled=false，确认须重新排上）', () => {
    expect(app, 'custom 确认传 enabled:true').toContain("{mode:'once',at:customRunIso(schedulePlanDraft.custom.minutes,nowIso),enabled:true}")
    expect(app, 'daily 确认传 enabled:true').toContain("{mode:'daily',enabled:true}")
    expect(sched, 'cfg.enabled 可选覆盖').toContain('...(cfg.enabled === undefined ? {} : { enabled: cfg.enabled })')
  })
  it('刊登成功须正向上架证据，验证码/错误页不得误判 PUBLISHED', () => {
    const pub = ws.split('async publishEbayCurrentListing(')[1]?.split('async saveEbayCurrentDraft(')[0] ?? ''
    expect(pub, '正向证据判据改共用 shared 单一真值（逐字用例见 ebayPublishedLanding.test.ts）').toContain('const {published,itemId}=readEbayPublishedLanding(url,body)')
    expect(pub, '非成功页中文点名').toContain('落地页非上架成功页（疑似验证码/错误页）')
  })
  it('上架编号落位用真实上架号，不是草稿号', () => {
    const seg = main.slice(main.indexOf('function startEbayBackgroundScheduler()'), main.indexOf('function startEbayBackgroundScheduler()') + 6000)
    expect(run, '链把 publish 返回的上架号交给收尾').toContain('deps.afterPublished(pub.itemId)')
    expect(seg, '收尾只认上架号并按它落位').toContain('afterPublished:async(publishedItemId?:string)=>')
    expect(seg, '落位必须 await 完成，编号/标题/价格/库存落库后才允许关页签').toContain('await landEbayPublishedListing(cfg.storeId,itemId,ebayLocalProductLandHints(product))')
    expect(seg, '拿草稿号落位会落空').not.toContain('markEbayDraftPublished(cfg.storeId,product.listingId,product.publishRef.id)')
    expect(seg).toContain('markEbayDraftPublished(cfg.storeId,product.listingId,itemId)')
    expect(seg).toContain('landEbayPublishedListing(cfg.storeId,itemId,ebayLocalProductLandHints(product))')
  })
})

describe('自动发布 · prepare 长挂不再永久阻塞后续到点', () => {
  it('执行链抽离到 scheduledPublishRun：整链 300s 竞态超时＋过期 token 守卫', () => {
    expect(run).toContain("import { raceTimeout } from './raceTimeout'")
    expect(run).toContain('SCHEDULED_RUN_TIMEOUT_MS=300_000')
    expect(run).toContain('await raceTimeout(chain,timeoutMs,SCHEDULED_RUN_TIMEOUT_MESSAGE)')
    expect(run, '每个 await 后拦截迟到续跑').toContain('const guard=()=>{if(expired)throw new Error(SCHEDULED_RUN_TIMEOUT_MESSAGE)}')
    expect(run, '超时后置过期，迟到结果不得写副作用').toContain('expired=true')
    expect(run).toContain('自动发布执行超时（300秒），已中止本轮，可重新开启自动发布重试')
  })
  it('App 接线：走 runScheduledPublishChain，flag 复位挪进 finally（超时/失败/成功都复位）', () => {
    expect(main).toContain("import { runScheduledPublishChain } from '../shared/scheduledPublishRun'")
    const line = main.slice(main.indexOf('function startEbayBackgroundScheduler()'), main.indexOf('function startEbayBackgroundScheduler()') + 6000)
    expect(line).toContain('await runScheduledPublishChain({title:product.title,skipFill:savedDraft,')
    expect(line).toContain('finally{scheduledRunningMain.set(id,false)}')
    expect(line, '失败写回不变（daily 记 lastRunAt、once 停用）').toContain("entry2?.mode==='daily'?{...entry2,lastRunAt:new Date().toISOString(),lastSkippedAt:''}:{enabled:false,at:entry2?.at||'',lastSkippedAt:''}")
    expect(line, '成功删 entry 不变').toContain('const m={...map};delete m[id]')
    expect(line, '旧的内联重试循环已移除').not.toContain("let lastError='';for(let attempt=0;attempt<2;attempt+=1)")
  })
})