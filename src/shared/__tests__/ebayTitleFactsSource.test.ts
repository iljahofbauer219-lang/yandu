/**
 * 原标优化事实源文案（共享纯函数）：
 * 面板必须报「本次生成实际采用的事实源与条数」，不能只报本地快照（货盘产品本地恒为 0 条 0 字）；
 * 失败原因分层且为全文中文并带动作入口，不留英文技术串。
 */
import { describe, expect, it } from 'vitest'
import { describeEbayTitleFactsFailure, formatEbayTitleFactsSourceDetail, formatEbayTitleFactsSummary } from '../ebayTitleFactsSource'
import type { EbayTitleFactsFailure, EbayTitleFactsPreview } from '../contracts'

const serverPreview: EbayTitleFactsPreview = {
  source: 'SERVER_PAGE',
  pageId: 'mXTChWVMqP6DK_5P',
  pageUrl: 'http://114.55.149.192/product-pages/mXTChWVMqP6DK_5P',
  specsCount: 13,
  descriptionChars: 2330,
  localSpecsCount: 0,
  localDescriptionChars: 0,
  fetchedAt: '2026-12-14T00:00:00.000Z'
}

describe('原标优化事实源文案', () => {
  it('服务器下载页：摘要只报条数与读取时间，来源细节交给标题与悬停提示', () => {
    const text = formatEbayTitleFactsSummary(serverPreview)
    expect(text).toContain('13')
    expect(text).toContain('2330')
    expect(text).toContain('读取于')
    expect(text).not.toContain('本次生成使用服务器下载页')
    expect(text).not.toContain('本地快照属性')
    const detail = formatEbayTitleFactsSourceDetail(serverPreview)
    expect(detail).toContain('服务器下载页')
    expect(detail).toContain('mXTChWVMqP6DK_5P')
  })

  it('回落本地快照与无事实：来源细节各自点明，不与摘要抢行', () => {
    expect(formatEbayTitleFactsSourceDetail({ ...serverPreview, source: 'LOCAL_SNAPSHOT' })).toContain('本地快照')
    expect(formatEbayTitleFactsSourceDetail({ ...serverPreview, source: 'NONE' })).toContain('没有可用事实')
  })

  it('回落本地快照：摘要点明已回落并附原因', () => {
    const text = formatEbayTitleFactsSummary({
      ...serverPreview,
      source: 'LOCAL_SNAPSHOT',
      failure: 'PAGE_UNREACHABLE',
      pageId: undefined,
      specsCount: 2,
      descriptionChars: 120,
      localSpecsCount: 2,
      localDescriptionChars: 120
    })
    expect(text).toContain('已回落本地快照')
    expect(text).toContain(describeEbayTitleFactsFailure('PAGE_UNREACHABLE'))
    expect(text).toContain('2')
  })

  it('无事实：摘要写明没有可用事实并附原因', () => {
    const text = formatEbayTitleFactsSummary({
      ...serverPreview,
      source: 'NONE',
      failure: 'NO_DOWNLOAD_RECORD',
      pageId: undefined,
      pageUrl: undefined,
      specsCount: 0,
      descriptionChars: 0
    })
    expect(text).toContain('没有可用事实')
    expect(text).toContain(describeEbayTitleFactsFailure('NO_DOWNLOAD_RECORD'))
  })

  it('四种失败原因各自点明根因，均为全文中文并带动作入口', () => {
    const expectations: Record<EbayTitleFactsFailure, RegExp> = {
      NO_DOWNLOAD_RECORD: /下载图文/,
      PAGE_UNREACHABLE: /服务器/,
      PAGE_EMPTY: /没有可解析/,
      LOCAL_EMPTY: /本地快照/
    }
    for (const failure of Object.keys(expectations) as EbayTitleFactsFailure[]) {
      const text = describeEbayTitleFactsFailure(failure)
      expect(text).toMatch(expectations[failure])
      expect(text).toMatch(/请/)
      expect(text).toMatch(/[。]$/)
      expect(text).not.toMatch(/[A-Za-z]/)
    }
  })
})
