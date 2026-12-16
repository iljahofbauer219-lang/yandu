import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-12-14 截图红黄两框）：eBay平台头部左侧标识必须显示内嵌浏览器里
 * ebay.com 页面顶部那枚 eBay 官方 logo（黄框），不是蓝底字母「e」回落。
 * 官方 logo 取自 ebay.com 头部内联 #gh-logo SVG，落地为本地资源，不热链任何线上地址；
 * 加载失败仍回落 <i>e</i>，不出现破图。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const css = readFileSync(path.resolve(process.cwd(), 'src/renderer/image-studio.css'), 'utf8')
const assetPath = path.resolve(process.cwd(), 'src/renderer/assets/logos/ebay.svg')
const asset = existsSync(assetPath) ? readFileSync(assetPath, 'utf8') : ''

describe('eBay平台头部标识 · 官方 logo 取源', () => {
  it('官方 logo 落地为本地资源：四色字标与 ebay.com 头部 #gh-logo 同源', () => {
    expect(existsSync(assetPath)).toBe(true)
    expect(asset).toContain('<svg')
    expect(asset).toContain('viewBox="0 0 122 48.592"')
    // eBay 官方四色：e 红 / b 蓝 / a 黄 / y 绿
    for (const color of ['#F02D2D', '#0968F6', '#FFBD14', '#92C821']) expect(asset).toContain(color)
    expect(asset.match(/<path /g) ?? []).toHaveLength(4)
  })

  it('本地资源不外链：除 SVG 命名空间外不得出现任何 http(s) 地址', () => {
    expect(asset).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/)
  })

  it('渲染层读取该本地资源作为标识初始值', () => {
    expect(app).toContain("import logoEbay from './assets/logos/ebay.svg'")
    expect(app).toContain('const [ebayPlatformLogo,setEbayPlatformLogo]=useState(logoEbay)')
    // 标识不得从任何线上地址或运行时数据赋值：只允许 onError 清空回落
    expect(app.match(/setEbayPlatformLogo\([^)]*\)/g) ?? []).toEqual(["setEbayPlatformLogo('')"])
  })

  it('保留 has-site-logo 钩子、img alt 与 onError 回落 <i>e</i>', () => {
    expect(app).toContain("<span className={ebayPlatformLogo?'has-site-logo':''}>")
    expect(app).toContain('<img src={ebayPlatformLogo} alt="eBay平台Logo" onError={()=>setEbayPlatformLogo(\'\')}/>')
    expect(app).toContain('<i>e</i>')
    expect(css).toContain('.ebay-platform-identity>span.has-site-logo')
    expect(css).toContain('.ebay-platform-identity>span img')
  })
})
