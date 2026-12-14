/**
 * 视频来源默认派生：
 * 有原视频 → 默认「使用原视频」；无原视频 → 默认「不制作视频」；
 * 默认必须由 originalVideoUrls 派生（父级可能异步补齐），不能写死初值，否则会闪一下「生成新视频」；
 * 手动改选后不被重渲染覆盖，切商品才按新商品重算；「（默认）」只标在真正默认的那张卡上。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = readFileSync('src/renderer/EbayVideoStudio.tsx','utf8')

const resetEffect = () => {
  const start = source.indexOf('setNarrationText(defaultNarration(title,storyboard))')
  return source.slice(start, source.indexOf('},[listingId])', start))
}

describe('视频来源 · 默认派生', () => {
  it('默认由原视频数量派生，不再写死生成新视频', () => {
    expect(source).toContain("const [videoMode,setVideoMode]=useState<'ORIGINAL'|'GENERATE'|'SKIP'|null>(null)")
    expect(source).not.toContain("useState<'ORIGINAL'|'GENERATE'|'SKIP'>('GENERATE')")
    expect(source).toContain("const defaultVideoMode:'ORIGINAL'|'SKIP'=originalVideoUrls.length?'ORIGINAL':'SKIP'")
    expect(source).toContain("const activeVideoMode=videoMode==='ORIGINAL'&&!originalVideoUrls.length?defaultVideoMode:(videoMode??defaultVideoMode)")
  })

  it('手动改选后不被重渲染覆盖，切商品才重算', () => {
    const reset = resetEffect()
    expect(reset).toContain('setVideoMode(null)')
    expect(reset).not.toContain("setVideoMode('GENERATE')")
    expect(source).toContain("disabled={originalVideoUrls.length===0} onClick={()=>setVideoMode('ORIGINAL')}")
    expect(source).toContain("onClick={()=>setVideoMode('GENERATE')}")
    expect(source).toContain("onClick={()=>setVideoMode('SKIP')}")
  })

  it('三张模式卡与三块内容都按派生后的模式渲染', () => {
    expect(source).not.toMatch(/(?<![=a-zA-Z])videoMode===/)
    expect(source.match(/activeVideoMode===/g)?.length).toBe(6)
  })

  it('「（默认）」只标在真正默认的那张卡上', () => {
    expect(source).not.toContain('AI 根据图片和描述生成 15 秒视频（默认）')
    expect(source).toContain("`检测到 ${originalVideoUrls.length} 个产品视频（默认）`")
    expect(source).toContain("跳过视频制作，直接进入下一步售价设定${originalVideoUrls.length?'':'（默认）'}")
  })
})
