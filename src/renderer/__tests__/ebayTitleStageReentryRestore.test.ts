/**
 * 退出流程后重进同一商品也要恢复标题草稿：
 * 进入动作会清空标题状态，而恢复 effect 原先只看商品 id，同商品重进不重跑 → 草稿读不回来；
 * 重进不得重复触发付费的千问核心商品词建议；旧的在途恢复结果不得覆盖新一次恢复。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')

const entryLine = () => {
  const start = app.indexOf('const selectForOptimization=async(product:EbayLocalProduct)=>{')
  return app.slice(start, app.indexOf("setActiveTab('optimize')}", start))
}
const suggestionGuard = () => {
  const start = app.indexOf('if(!preference&&selectedListing&&activeStore){')
  return app.slice(start, app.indexOf('void window.desktop.ebay.suggestResearchQuery(', start))
}
const restoreThen = () => {
  const start = app.indexOf(']).then(([snapshot,history,decision,contentRecord,stageDrafts])=>{')
  return app.slice(start, start + 160)
}

describe('标题阶段草稿 · 退出后重进同一商品', () => {
  it('进入优化环节会递增进入计数并清掉残留提示', () => {
    const entry = entryLine()
    expect(entry).toContain('setOptimizeEntryTick(current=>current+1)')
    expect(entry).toContain("setNotice('')")
  })

  it('恢复 effect 依赖进入计数，同商品重进也会重跑', () => {
    expect(app).toContain('const [optimizeEntryTick,setOptimizeEntryTick]=useState(0)')
    expect(app).toContain('},[activeStore?.id,selectedListing?.id,optimizeEntryTick])')
  })

  it('千问核心商品词建议每个商品每次会话只发一次', () => {
    expect(app).toContain('const researchQuerySuggestedRef=useRef<Set<string>>(new Set())')
    const guard = suggestionGuard()
    expect(guard).toContain('researchQuerySuggestedRef.current.has(')
    expect(guard).toContain('researchQuerySuggestedRef.current.add(')
  })

  it('旧的在途恢复结果不会覆盖新一次恢复', () => {
    expect(restoreThen()).toContain('if(cancelled)return')
  })
})
