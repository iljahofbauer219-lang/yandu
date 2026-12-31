/**
 * 「确认所有最终图片」后不得再出现待检提示（2026-12-25 梁宇皓 Win 机售价设定红框＋左上横幅）：
 * 原口径＝确认即视为图片优化已过（App.tsx「已确认所有最终图片」注释），但 footer 待检文案与保存门禁漏豁免；
 * 且采纳态只活在面板 emit 的内存里，切页签/重启即丢。本守卫钉住：豁免、确认态落盘回灌、重检按钮保留。
 */
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8').replace(/\r\n/g, '\n')

const runHelper = (stored: string | null) => {
  const source = app.match(/function readPersistedFinalAdoption\([\s\S]*?\n}\n/)?.[0] || ''
  expect(source, 'readPersistedFinalAdoption 必须存在').toContain('function readPersistedFinalAdoption')
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
  return runInNewContext(`${js}; readPersistedFinalAdoption('L1')`, {
    localStorage: { getItem: () => stored },
    ebayImagePurposes: ['HERO', 'PRODUCT', 'PAIN_POINT', 'SCENE']
  })
}

describe('确认态落盘回灌（不依赖图片面板挂载）', () => {
  it('无确认快照（preConfirmKept 缺）不回灌', () => {
    expect(runHelper(JSON.stringify({ keptByCategory: { HERO: ['u1'] } }))).toBeNull()
    expect(runHelper(null)).toBeNull()
  })
  it('有确认快照时按四类回灌采纳态与人工采纳键', () => {
    const kept = { HERO: ['h1'], PRODUCT: ['p1'], PAIN_POINT: ['s1'], SCENE: ['c1'] }
    const out = runHelper(JSON.stringify({ preConfirmKept: {}, keptByCategory: kept }))
    expect(out.mapped).toEqual(kept)
    expect(out.manual['STAGE-HERO-0']).toBe('h1')
    expect(out.manual['STAGE-SCENE-0']).toBe('c1')
  })
  it('App 在选品/进入优化时回灌，且不清掉面板在途采纳', () => {
    expect(app).toContain('const restored=readPersistedFinalAdoption(selectedListing.listingId)')
    expect(app).toContain('setAcceptedGeneratedImages(current=>Object.keys(current).length?current:restored.mapped)')
  })
})

describe('确认后待检提示与保存门禁豁免', () => {
  it('footer 待检文案认 imageAdoptionComplete', () => {
    expect(app).toContain('const pricingImageCheckPending=!pricingImageStageBlockers.length&&finalImageCheckPendingRaw&&!imageAdoptionComplete')
  })
  it('保存门禁仅在未确认时才拦「仍在自动检查」', () => {
    expect(app).toContain("if((!finalImageInspection||finalImageChecking)&&!imageAdoptionComplete){setEbayError('最终图片图集仍在自动检查，请稍候。')")
  })
  it('重检按钮保留：检查未返回即可点，与是否确认无关', () => {
    expect(app).toContain('{!pricingImageStageBlockers.length&&finalImageCheckPendingRaw?<button type="button" disabled={finalImageChecking} onClick={()=>void runFinalImageInspectionNow()}>立即重新检查最终图集</button>:null}')
  })
  it('只有实际自动检查通过才在成功文案中写「通过自动检查」', () => {
    expect(app).toContain("张${finalImageInspectionPassed?'通过自动检查':'已由人工确认'}并转存自有服务器")
  })
})