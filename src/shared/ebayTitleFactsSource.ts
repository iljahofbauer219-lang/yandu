import type { EbayTitleFactsFailure, EbayTitleFactsPreview } from './contracts'

const FAILURE_TEXT: Record<EbayTitleFactsFailure, string> = {
  NO_DOWNLOAD_RECORD: '该产品还没有在货盘完成「下载图文」，服务器上没有可用的产品页内容：请先到「我的货盘」完成下载图文，再回来生成标题方案。',
  PAGE_UNREACHABLE: '服务器产品页暂时读取失败（网络不可达或登录已失效）：请检查网络连接后点击「重试读取」；若提示登录失效，请重新登录后重试。',
  PAGE_EMPTY: '服务器产品页已打开但没有可解析的属性与正文（页面可能改版）：请到「我的货盘」重新下载图文后点击「重试读取」。',
  LOCAL_EMPTY: '本地快照里没有可用的属性与正文，且该产品没有可读的服务器产品页：请先到「我的货盘」完成下载图文，或点击「重试读取」再试一次。'
}

/** 事实源不可用的全文中文原因：点明根因并给动作入口，不留英文技术串 */
export function describeEbayTitleFactsFailure(failure: EbayTitleFactsFailure): string {
  return FAILURE_TEXT[failure]
}

function clockText(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '刚刚'
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

/** 面板事实源摘要：只报本次生成实际采用的条数与读取时间，来源细节交给标题与悬停提示，避免把这一行撑得过长 */
export function formatEbayTitleFactsSummary(preview: EbayTitleFactsPreview): string {
  if (preview.source === 'SERVER_PAGE') {
    return `属性 ${preview.specsCount} 条 · 正文 ${preview.descriptionChars} 字（读取于 ${clockText(preview.fetchedAt)}）。`
  }
  const reason = preview.failure ? describeEbayTitleFactsFailure(preview.failure) : ''
  if (preview.source === 'LOCAL_SNAPSHOT') {
    return `已回落本地快照：属性 ${preview.specsCount} 条 · 正文 ${preview.descriptionChars} 字。${reason}`
  }
  return `没有可用事实，本次无法生成标题方案。${reason}`
}

/** 来源细节：面板悬停提示用，保留服务器下载页页号，不占正文一行 */
export function formatEbayTitleFactsSourceDetail(preview: EbayTitleFactsPreview): string {
  if (preview.source === 'SERVER_PAGE') {
    return `本次生成使用服务器下载页 ${preview.pageId || '（页号未取得）'} 的事实。`
  }
  if (preview.source === 'LOCAL_SNAPSHOT') {
    return '本次生成已回落本地快照。'
  }
  return '本次生成没有可用事实。'
}
