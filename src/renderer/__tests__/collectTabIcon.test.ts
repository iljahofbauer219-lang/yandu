import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { collectTabIconSpec } from '../siteLogos'

const appSource = readFileSync('src/renderer/App.tsx', 'utf8')

describe('采集浏览器页签图标口径', () => {
  it('大健 home-1688 无 favicon 时兜底「大」，绝不再落「淘」', () => {
    const spec = collectTabIconSpec({ id: 'home-1688', platform: '1688', title: '大健云仓采购' }, 'GIGACLOUD')
    expect(spec.imageUrl).toBeUndefined()
    expect(spec.fallback).toBe('大')
  })

  it('有真实 faviconUrl 时优先给图片地址，并保留平台兜底字供加载失败回退', () => {
    const spec = collectTabIconSpec(
      { id: 'home-1688', platform: '1688', title: '大健云仓采购', faviconUrl: 'https://www.gigab2b.com/favicon.ico' },
      'GIGACLOUD'
    )
    expect(spec.imageUrl).toBe('https://www.gigab2b.com/favicon.ico')
    expect(spec.fallback).toBe('大')
  })

  it('非 http(s)/data:image 的 faviconUrl 不采纳为图片', () => {
    expect(collectTabIconSpec({ id: 'home-1688', platform: '1688', faviconUrl: 'about:blank' }, 'GIGACLOUD').imageUrl).toBeUndefined()
  })

  it('1688 首页兜底「淘」，大健组内 1688 明细页兜底「大」，Ozon 兜底「O」，通用页用标题简称', () => {
    expect(collectTabIconSpec({ id: 'home-1688', platform: '1688', title: '1688 采购' }, '1688').fallback).toBe('淘')
    expect(collectTabIconSpec({ id: 't1', platform: '1688', title: '某商品', group: 'GIGACLOUD' }, 'GIGACLOUD').fallback).toBe('大')
    expect(collectTabIconSpec({ id: 't2', platform: '1688', title: '某商品' }, '1688').fallback).toBe('淘')
    expect(collectTabIconSpec({ id: 'home-ozon', platform: 'ozon', title: 'Ozon 市场' }, '').fallback).toBe('O')
    expect(collectTabIconSpec({ id: 'web-1', platform: 'web', generic: true, title: '某网站' }, '').fallback).toBe('某网')
    expect(collectTabIconSpec({ id: 'web-2', platform: 'web', generic: true, title: '' }, '').fallback).toBe('◎')
  })

  it('App.tsx 采集页签栏已接入 CollectTabIcon 且移除写死「淘」三元表达式', () => {
    expect(appSource).toContain('<CollectTabIcon tab={tab} supplyGroup={supplyGroup}/>')
    expect(appSource).not.toContain("tab.generic?'◎':tab.platform === 'ozon' ? '◉' : '淘'")
    expect(appSource).toContain('function CollectTabIcon({ tab, supplyGroup }')
    expect(appSource).toContain('onError={() => setFailedUrl(spec.imageUrl || \'\')}')
  })
})
