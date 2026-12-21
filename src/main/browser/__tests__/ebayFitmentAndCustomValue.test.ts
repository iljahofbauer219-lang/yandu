import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { BrowserWorkspace } from '../BrowserWorkspace'
import type { EbayFitmentPlan } from '../../../shared/ebayFitmentPlan'

/**
 * 必填标记/候选总数抄录、「添加自定义值」写页、适用性（Compatibility）读写（2026-12-16 用户拍板）。
 * 行为层：fillCurrentEbayFitment 只作用于当前 eBay 刊登页，脚本判失败一律按未填处理并原样回传中文原因。
 * 脚本层：读取脚本抄 aria 记号并认中文总数（读不到记 0，绝不拿已渲染条数冒充）；写页脚本点「添加自定义值」
 * 且全程不派发回车；适用性脚本只点适用性面板自己的按钮，绝不碰最终刊登。
 */
const ws = readFileSync(path.resolve(__dirname, '../BrowserWorkspace.ts'), 'utf8')

const fitMethod = BrowserWorkspace.prototype.fillCurrentEbayFitment as unknown as (
  this: Record<string, unknown>, accountId: string, plan: EbayFitmentPlan
) => Promise<{ status: string; reason: string; selectedTrims: string[]; url: string }>

const readMethod = BrowserWorkspace.prototype.readEbayCurrentFitment as unknown as (
  this: Record<string, unknown>, accountId: string
) => Promise<{ url: string; hasBlock: boolean; empty: boolean; text: string }>

const PLAN: EbayFitmentPlan = { make: 'Toyota', model: 'Tacoma', years: [2024, 2025, 2026], trimKeywords: ['Crew Cab', '4-Door'], evidence: 'For 2024-2026 Toyota Tacoma' }

function makeHost(scriptResult: unknown, url = 'https://www.ebay.com/lstng?draftId=1&mode=AddItem') {
  const scripts: string[] = []
  const executeJavaScript = vi.fn(async (script: string) => { scripts.push(script); return scriptResult })
  const proto = BrowserWorkspace.prototype as unknown as Record<string, unknown>
  const host: Record<string, unknown> = {
    activeTabId: 'tab-1',
    detailTabs: new Map([['tab-1', { view: { webContents: { executeJavaScript, getURL: () => url } } }]]),
    sleep: async () => undefined,
    buildFitmentWriteScript: proto.buildFitmentWriteScript,
    buildFitmentReadScript: proto.buildFitmentReadScript
  }
  return { host, scripts }
}

describe('适用性写页 · 只写当前刊登页且失败不写', () => {
  it('脚本返回成功时按已勾选车款回传 APPLIED', async () => {
    const { host, scripts } = makeHost({ ok: true, reason: '', selectedTrims: ['2024 Toyota Tacoma Crew Cab 4-Door'], makeApplied: 'Toyota', modelApplied: 'Tacoma', yearsApplied: [2024] })
    const result = await fitMethod.call(host, 'ebay:s1', PLAN)
    expect(result.status).toBe('APPLIED')
    expect(result.selectedTrims).toEqual(['2024 Toyota Tacoma Crew Cab 4-Door'])
    expect(scripts[0]).toContain('fitmentFrame')
    expect(scripts[0]).toContain('save-vehicles')
  })

  it('脚本判失败时按未填处理并原样回传中文原因（不谎报已写）', async () => {
    const { host } = makeHost({ ok: false, reason: 'eBay 车型下拉里没有「Camry」，请在页面人工填写适用性', selectedTrims: [] })
    const result = await fitMethod.call(host, 'ebay:s1', { ...PLAN, model: 'Camry' })
    expect(result.status).toBe('SKIPPED')
    expect(result.reason).toContain('Camry')
  })

  it('当前页签不是 eBay 刊登页一律拒绝，绝不写错页', async () => {
    const { host, scripts } = makeHost({ ok: true, reason: '', selectedTrims: [] }, 'https://www.ebay.com/sh/ovw')
    await expect(fitMethod.call(host, 'ebay:s1', PLAN)).rejects.toThrow(/刊登页/)
    expect(scripts).toEqual([])
  })

  it('没有打开的页签时报完整中文', async () => {
    const proto = BrowserWorkspace.prototype as unknown as Record<string, unknown>
    const host: Record<string, unknown> = { activeTabId: 'tab-1', detailTabs: new Map(), sleep: async () => undefined, buildFitmentWriteScript: proto.buildFitmentWriteScript, buildFitmentReadScript: proto.buildFitmentReadScript }
    await expect(fitMethod.call(host, 'ebay:s1', PLAN)).rejects.toThrow(/页签/)
  })
})

describe('适用性读回 · 当前页已有车辆时供主进程判「不覆盖」', () => {
  it('读回主页面适用性区块原文与是否为空', async () => {
    const { host, scripts } = makeHost({ hasBlock: true, empty: true, text: '适用性 添加车辆' })
    const result = await readMethod.call(host, 'ebay:s1')
    expect(result.hasBlock).toBe(true)
    expect(result.empty).toBe(true)
    expect(result.text).toContain('适用性')
    expect(scripts[0]).toContain('适用性')
  })

  it('当前页签不是刊登页一律拒绝', async () => {
    const { host, scripts } = makeHost({ hasBlock: false, empty: true, text: '' }, 'https://www.ebay.com/sh/ovw')
    await expect(readMethod.call(host, 'ebay:s1')).rejects.toThrow(/刊登页/)
    expect(scripts).toEqual([])
  })
})

describe('读取脚本 · 必填标记与候选总数', () => {
  const si = ws.indexOf('private buildInspectRequirementsScript(')
  const script = ws.slice(si, ws.indexOf('async readCurrentEbaySettings(', si))

  it('抄回标签旁提示按钮的 aria 记号与控件 aria-invalid（中文界面必填只在这里）', () => {
    expect(si).toBeGreaterThan(-1)
    expect(script).toContain('requirementMarks')
    expect(script).toContain('aria-invalid')
    expect(script).toContain("getAttribute('aria-controls')")
  })

  it('候选总数认中文「共 N 个」，读不到就记 0，绝不拿已渲染条数冒充', () => {
    expect(script).toContain('共\\s*([\\d,]+)\\s*个')
    expect(script).toContain('row.menuOptionsTotal=total;')
    expect(script).not.toContain('row.menuOptionsTotal=total||opts.length')
  })
})

describe('读取路由 · 读产品自己的草稿页', () => {
  it('inspect 接收 publishRef 并交给 shared 路由判据（不再无条件另开空白 AddItem）', () => {
    const start = ws.indexOf('async inspectEbayListingRequirements(')
    const seg = ws.slice(start, ws.indexOf('private async readEbayRequirementsInBackgroundView(', start))
    expect(start).toBeGreaterThan(-1)
    expect(seg).toContain('resolveEbayListingTarget({itemId:listingId,categoryId,publishRef')
  })
})

describe('写页脚本 · 候选里没有该值时走「添加自定义值」', () => {
  const si = ws.indexOf('private buildSpecificsWriteScript(')
  const method = ws.slice(si, ws.indexOf('\n  private buildFitmentWriteScript(', si))

  it('认中英文自定义值按钮并点它，全程不派发回车', () => {
    expect(si).toBeGreaterThan(-1)
    expect(method).toContain('添加自定义值')
    expect(method).toMatch(/add custom value/i)
    expect(method).not.toContain('KeyboardEvent')
    expect(method).not.toContain('keyCode:13')
  })

  it('落定仍以回读为准；既没有候选又加不上自定义值时点名人工', () => {
    expect(method).toContain("getAttribute('aria-checked')==='true'")
    expect(method).toContain('候选里没有该值，且未能添加自定义值，请在页面人工填写')
  })
})

describe('适用性脚本 · 闸门', () => {
  const si = ws.indexOf('private buildFitmentWriteScript(')
  const method = ws.slice(si, ws.indexOf('\n  private buildFixedFillScript(', si))

  it('认同源 iframe 与三个级联下拉、展开车款树并勾选后保存', () => {
    expect(si).toBeGreaterThan(-1)
    expect(method).toContain('fitmentFrame')
    expect(method).toContain('enhanced-select')
    expect(method).toContain('expand-collapse-button')
    expect(method).toContain('l1-text')
    expect(method).toContain('save-vehicles')
  })

  it('任一步失败都点取消不写入，且绝不碰最终刊登', () => {
    expect(method).toContain('button[name="cancel"]')
    expect(method).not.toContain('刊登')
  })
})

/**
 * 2026-12-16 实机根因（草稿 5284397273302）：确认清单点「确认并自动填写」后适用性报
 * 「eBay 车型下拉里没有「Wrangler」」，但现网 Jeep 车型表 75 个候选里确有精确 Wrangler。
 * 真因二合一：①panelOf() 取 iframe 文档里第一个 .enhanced-select-options，品牌面板选完不关，
 * 车型那步就把值输进品牌面板（474 个品牌里当然没有 Wrangler）；②pickOption 见 combo.disabled
 * 就直接判失败，而车型/年份下拉要等上一级选完后异步启用（实测 500~900ms+）。
 * 现网 DOM 凭据：按钮 aria-expanded、面板 #filterN-enhancedSelectOptions、二者同在 .enhanced-select 容器内。
 */
describe('适用性脚本 · 级联面板归属与启用等待（实机根因修复）', () => {
  const si = ws.indexOf('private buildFitmentWriteScript(')
  const method = ws.slice(si, ws.indexOf('\n  private buildFixedFillScript(', si))

  it('面板只认本下拉自己的 .enhanced-select 容器，绝不拿文档里第一个面板', () => {
    expect(method).toContain("combo.closest('.enhanced-select')")
    expect(method).not.toContain("doc.querySelector('.enhanced-select-options')")
  })

  it('目标下拉未启用时轮询等待启用，不再一 disabled 就判失败', () => {
    const waitIdx = method.indexOf('const waitEnabled=')
    const guardIdx = method.indexOf('if(!combo||combo.disabled)return false')
    expect(method).toContain('const combo=await waitEnabled(key)')
    expect(method).toMatch(/waitEnabled[\s\S]{0,200}disabled/)
    // 等足仍不启用才允许兜底失败：兜底必须排在等待之后，不能是一进来就 return false。
    expect(waitIdx).toBeGreaterThan(-1)
    expect(guardIdx).toBeGreaterThan(waitIdx)
  })

  it('选完即关闭本下拉自己的面板，下一步不会再输进上一层面板', () => {
    expect(method).toMatch(/panelFor\(combo\)[\s\S]{0,80}combo\.click\(\)/)
  })

  it('三个级联下拉都按序号取并走同一条等待+归属路径', () => {
    expect(method).toContain('pickOption(1,')
    expect(method).toContain('pickOption(2,')
    expect(method).toContain('pickOption(3,')
  })
})

/**
 * 2026-12-16 实机二轮根因：修好面板归属后，同一代码两次跑结果不同——
 * ①pickOption 点完只等 600ms 读一次，eBay 勾选态与按钮文本异步落定（实测 1500ms 后才读到
 * aria-checked=true、按钮文本 Jeep），偶发把已选中的 Jeep 误判成没选上，后续下拉全 disabled；
 * ②车款树在年份选完后异步拉取，展开循环第一轮看不到展开按钮就 break，紧接着读树必是 0 节点，
 * 误报「车款树里没有名称同时含「4-Door」的车款」（探针实证头部为 Select all 0 vehicle trims）。
 * 两处同根：异步落定被单次读/提前 break 当成终态。改轮询回读、先等树出节点再展开。
 */
describe('适用性脚本 · 勾选落定轮询与车款树就绪等待（实机根因修复）', () => {
  const si = ws.indexOf('private buildFitmentWriteScript(')
  const method = ws.slice(si, ws.indexOf('\n  private buildFixedFillScript(', si))

  it('点选后轮询回读勾选态，不再 600ms 读一次就判失败', () => {
    const clickIdx = method.indexOf('hit.click()')
    const closeIdx = method.indexOf('选完关掉本下拉自己的面板')
    const seg = method.slice(clickIdx, closeIdx)
    expect(seg).toMatch(/for\(let i=0;i<\d+;i\+=1\)\{/)
    expect(seg).toContain('marked(again)')
    expect(seg).toMatch(/if\(settled\)break/)
    expect(seg).toMatch(/await wait\(\d+\)/)
  })

  it('车款树先等节点出现再展开，第一轮没有展开按钮不再直接判空', () => {
    const yearIdx = method.indexOf('for(const year of __yanduFitment.years)')
    const expandIdx = method.indexOf('for(let pass=0;pass<6;pass+=1){', yearIdx)
    const seg = method.slice(yearIdx, expandIdx)
    expect(seg).toContain("span.node-text[role=\"checkbox\"]")
    expect(seg).toMatch(/for\(let i=0;i<\d+;i\+=1\)/)
    expect(seg).toMatch(/if\(.+\.length\)break/)
  })

  it('展开后重新取节点集合，不用展开前的旧快照勾选', () => {
    const expandIdx = method.indexOf('for(let pass=0;pass<6;pass+=1){')
    const tail = method.slice(expandIdx)
    const lastAssign = tail.lastIndexOf('allNodes=[')
    expect(lastAssign).toBeGreaterThan(tail.indexOf('for(let pass=0;pass<6;pass+=1){'))
  })
})

/**
 * 2026-12-16 实机三轮根因（探针 17-trim-tree-polled.json）：树加载后 15 个车款全在，
 * 但 class 归属与旧假设相反——父节点「Jeep Wrangler 2018」才是 node-text l1-text，
 * 15 个真正可勾选的车款叶子（Unlimited Sport Sport Utility 4-Door… 等）只是 node-text。
 * 旧代码 leaves=filter(includes('l1-text')) 把父节点当叶子，pool 只剩「Jeep Wrangler 2018」
 * 一行，自然永远找不到含「4-Door」的车款。叶子必须排除 l1-text。
 */
describe('适用性脚本 · 车款叶子排除父节点（实机根因修复）', () => {
  const si = ws.indexOf('private buildFitmentWriteScript(')
  const method = ws.slice(si, ws.indexOf('\n  private buildFixedFillScript(', si))

  it('l1-text 是父节点，叶子取不含 l1-text 的 node-text', () => {
    expect(method).toContain("allNodes.filter(el=>!String(el.className||'').includes('l1-text'))")
    expect(method).not.toContain("allNodes.filter(el=>String(el.className||'').includes('l1-text'))")
  })
})


/**
 * 2026-12-16 实机四轮根因（探针 20-read-scope.json）：页面已有 10 款车时 apply 仍进写入流程，
 * 「不覆盖」闸门失效。真因＝读取脚本区块选取落空：entry.closest('[class*="summary__section"],section')
 * 在现网匹配不到，退回 entry.parentElement 只拿到「适用性 编辑」标题行；真正的区块是
 * .smry.summary--fitments（含「已添加 10 款适用车辆」/ "10 compatible vehicles added."）。
 * 且车辆摘要只有计数没有年份，hasVehicles 只认年份必漏。区块优先认 summary--fitments，
 * 计数文案与英文文案都算已有车辆，方向仍偏向「已有车辆就不动」。
 */
describe('适用性读回 · 已有车辆计数与区块归属（实机根因修复）', () => {
  const si = ws.indexOf('private buildFitmentReadScript(')
  const method = ws.slice(si, ws.indexOf('\n  private buildFixedFillScript(', si))

  it('区块优先认 .summary--fitments，不再退回标题行当整块', () => {
    expect(si).toBeGreaterThan(-1)
    expect(method).toContain("closest('.summary--fitments")
  })

  it('「已添加 N 款适用车辆」与英文计数都判为已有车辆，不只认年份', () => {
    expect(method).toContain('已添加')
    expect(method).toMatch(/compatible vehicles added/i)
    expect(method).toMatch(/hasVehicles=.*已添加|已添加.*hasVehicles/s)
  })
})


/**
 * 2026-12-16 实机根因（同次自动填写通知回读）：
 * ①三个 Yes/No 药丸（Universal Fitment／Performance Part／Vintage Part）报「点击后未落定」，
 * 但现网 Universal Fitment 的 No 已是 aria-pressed="true"——点击其实生效，是点完只等 400ms
 * 单读一次就判失败（与 Jeep 勾选落定同根因：异步落定被单读当终态）。
 * ②Manufacturer Part Number 报「无预设候选请人工」：探针实证该面板初始只有输入框，
 * 输入值后 eBay 动态给出「添加自定义值」候选（role="menuitemcheckbox"），既有检索+自定义值
 * 路径完全能写，只是 if(!list) 在输入前就提前跳过。有输入框就不许提前报人工。
 */
describe('写页脚本 · Yes/No 药丸落定轮询与自行输入菜单（实机根因修复）', () => {
  const si = ws.indexOf('private buildSpecificsWriteScript(')
  const method = ws.slice(si, ws.indexOf('\n  private buildFitmentWriteScript(', si))

  it('目标药丸已选中时直接判落定，不重复点', () => {
    const yesnoIdx = method.indexOf("row.control==='YESNO'")
    const clickIdx = method.indexOf('pill.click()', yesnoIdx)
    expect(method.slice(yesnoIdx, clickIdx)).toContain("pressed=pill.getAttribute('aria-pressed')==='true'")
  })

  it('点击后轮询回读 aria-pressed，不再 400ms 单读判死', () => {
    const clickIdx = method.indexOf('pill.click()')
    const seg = method.slice(clickIdx, method.indexOf("row.control==='TEXT'", clickIdx))
    expect(seg).toMatch(/for\(let i=0;i<\d+;i\+=1\)\{await wait\(\d+\)/)
    expect(seg).toContain("now.getAttribute('aria-pressed')==='true'")
    expect(seg).toContain('pressed=true;break')
  })

  it('无候选列表但有输入框时不提前报人工，走检索+自定义值路径', () => {
    expect(method).toContain("if(!list&&!panel.querySelector('input")
    expect(method).toContain('此项无预设候选（eBay 自行输入），请在页面人工填写')
  })
})

/**
 * 2026-12-16 实机：同一次自动填写里 9 个槽位被报「页面没有该槽位」（Number of Pieces／
 * Placement on Vehicle／Features／Manufacturer Part Number／Finish／Universal Fitment／
 * Performance Part／Vintage Part／Item Length），但写完后同页 rowOf 对这 9 行全部命中
 * （展开 22 行、折叠 17 行都含它们，容器只有 1 个）——即写入当时区块尚未渲染到这些行，
 * 属时序缺口而非选择器错误。故写前等区块就绪、查不到时重试，不再一次就报没有。
 */
describe('写页脚本 · 槽位未渲染时等待重试（实机根因修复）', () => {
  const si = ws.indexOf('private buildSpecificsWriteScript(')
  const method = ws.slice(si, ws.indexOf('\n  private buildFitmentWriteScript(', si))

  it('开写前先等物品详情区块渲染出行', () => {
    expect(method).toMatch(/for\(let i=0;i<\d+;i\+=1\)\{if\(document\.querySelector\('\.summary__attributes--field'\)\)break;await wait\(\d+\)\}/)
  })

  it('查不到槽位时展开并重试多轮，仍没有才报「页面没有该槽位」', () => {
    expect(method).toMatch(/if\(!field\)\{for\(let i=0;i<\d+&&!field;i\+=1\)/)
    expect(method).toContain('页面没有该槽位')
  })
})
