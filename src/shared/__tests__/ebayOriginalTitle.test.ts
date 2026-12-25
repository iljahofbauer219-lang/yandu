import { describe, expect, it } from 'vitest'
import { EBAY_TITLE_MAX_LENGTH, isPlausibleEbayTitle, pickEbayGridOriginalTitle, pickEbayOriginalTitle, resolveEbayPluginItemTitle } from '../ebayOriginalTitle'

/**
 * 用户口径（2026-12-17）：「线上产品」显示的标题必须与 eBay 实际刊登的标题一致。
 * 实证（活体 CDP，lang=zh 物品页）：买家页会机器翻译——h1 与 JSON-LD Product.name 都是中文译文，
 * 整块标题容器的 textContent 还会把「译文 + 页面提示文字 + 原文」拼成一串；原文只出现在
 * .x-item-title__infoOverlay_content 与 document.title / og:title（带 " | eBay" 后缀）。
 * 卖家专区在售栏（/sh/lst/active）不翻译，行内标题即原文。
 */
const TRANSLATED = '重型折叠备用轮胎托架房车拖车安装 4 英寸方形保险杠 15" 16"'
const CONTAMINATED = '重型折叠备用轮胎托架房车拖车安装 4 英寸方形保险杠 15" 16"-显示原刊登标题原文Heavy Duty Folding Spare Tire Carrier RV Trailer Mount 4" Square Bumpers 15" 16"'
const ORIGINAL = 'Heavy Duty Folding Spare Tire Carrier RV Trailer Mount 4" Square Bumpers 15" 16"'

describe('pickEbayOriginalTitle', () => {
  it('中文态物品页：原文浮层优先，译文 JSON-LD 与被污染的 DOM 一律不用', () => {
    expect(pickEbayOriginalTitle({
      titleNodePresent: true,
      originalOverlayText: ORIGINAL,
      documentTitle: `${ORIGINAL} | eBay`,
      structuredName: TRANSLATED,
      domText: CONTAMINATED
    })).toBe(ORIGINAL)
  })

  it('没有原文浮层时取 document.title 并剥掉 " | eBay" 后缀，仍不采用译文 JSON-LD', () => {
    expect(pickEbayOriginalTitle({
      titleNodePresent: true,
      documentTitle: `  ${ORIGINAL}  |  eBay `,
      structuredName: TRANSLATED,
      domText: CONTAMINATED
    })).toBe(ORIGINAL)
  })

  it('非物品页（错误页/验证页）没有标题节点：即使 document.title 有值也返回空串', () => {
    expect(pickEbayOriginalTitle({ titleNodePresent: false, documentTitle: 'Error Page | eBay' })).toBe('')
    expect(pickEbayOriginalTitle({ documentTitle: 'Error Page | eBay' })).toBe('')
    expect(pickEbayOriginalTitle({ titleNodePresent: false, originalOverlayText: '   ', documentTitle: 'Error Page | eBay', structuredName: null, domText: null })).toBe('')
  })

  it('document.title 缺失时回落结构化名（JSON-LD 实体解码），再回落 DOM 文本并归一空白', () => {
    expect(pickEbayOriginalTitle({
      titleNodePresent: true,
      documentTitle: '   ',
      structuredName: 'Heavy Duty Folding Spare Tire Carrier RV Trailer Mount 4&#034; Square Bumpers 15&#034; 16&#034;',
      domText: CONTAMINATED
    })).toBe(ORIGINAL)
    expect(pickEbayOriginalTitle({ titleNodePresent: true, structuredName: 'Support &amp; Multi-Functional', domText: '' })).toBe('Support & Multi-Functional')
    expect(pickEbayOriginalTitle({ titleNodePresent: true, structuredName: null, domText: '  Heavy   Duty \n Carrier  ' })).toBe('Heavy Duty Carrier')
  })

  it('全部候选为空时返回空串', () => {
    expect(pickEbayOriginalTitle({})).toBe('')
    expect(pickEbayOriginalTitle({ titleNodePresent: true, documentTitle: null, originalOverlayText: null, structuredName: null, domText: null })).toBe('')
  })
})

describe('isPlausibleEbayTitle', () => {
  it('eBay 标题上限 80 字符：原文通过', () => {
    expect(EBAY_TITLE_MAX_LENGTH).toBe(80)
    expect(isPlausibleEbayTitle(ORIGINAL)).toBe(true)
    expect(isPlausibleEbayTitle('x'.repeat(80))).toBe(true)
  })

  it('超出上限或为空即判不可信（本次污染样本 124 字符）', () => {
    expect(CONTAMINATED.length).toBeGreaterThan(EBAY_TITLE_MAX_LENGTH)
    expect(isPlausibleEbayTitle(CONTAMINATED)).toBe(false)
    expect(isPlausibleEbayTitle('x'.repeat(81))).toBe(false)
    expect(isPlausibleEbayTitle('   ')).toBe(false)
  })
})

/**
 * 网格卡（店铺目录页 / 搜索页）实证（2026-12-18 活体 CDP，zh 会话）：卡片标题节点结构为
 * <span class="su-styled-text primary default">原文</span><span class="clipped">在新窗口或标签中打开</span>，
 * 中文只来自无障碍后缀；img alt 与首个 su-styled-text 都是英文原文，anchor 文本与 title 属性为空。
 */
describe('pickEbayGridOriginalTitle', () => {
  const GRID_ORIGINAL = 'Left Driver Side Power Running Board Motor for Chevy Silverado 1500 GMC Cadillac'
  const GRID_SUFFIXED = `${GRID_ORIGINAL}在新窗口或标签中打开`

  it('剥掉无障碍后缀的卡片标题优先，其次图片 alt', () => {
    expect(pickEbayGridOriginalTitle({ cardTitleText: GRID_ORIGINAL, imageAlt: GRID_ORIGINAL, anchorText: '', anchorTitleAttribute: '' })).toBe(GRID_ORIGINAL)
    expect(pickEbayGridOriginalTitle({ cardTitleText: '', imageAlt: GRID_ORIGINAL })).toBe(GRID_ORIGINAL)
  })

  it('未剥后缀的污染候选（实测 90 字符）超上限即弃用，回落下一个可信候选', () => {
    expect(GRID_SUFFIXED.length).toBeGreaterThan(EBAY_TITLE_MAX_LENGTH)
    expect(pickEbayGridOriginalTitle({ cardTitleText: GRID_SUFFIXED, imageAlt: GRID_ORIGINAL })).toBe(GRID_ORIGINAL)
  })

  it('候选全为空或全超上限时返回空串，绝不产出不可信标题', () => {
    expect(pickEbayGridOriginalTitle({ cardTitleText: GRID_SUFFIXED, imageAlt: '', anchorText: '   ', anchorTitleAttribute: null })).toBe('')
    expect(pickEbayGridOriginalTitle({})).toBe('')
  })

  it('归一空白，并按 anchor 文本、title 属性依次回落', () => {
    expect(pickEbayGridOriginalTitle({ cardTitleText: null, imageAlt: null, anchorText: '  Running   Boards \n Side Step ' })).toBe('Running Boards Side Step')
    expect(pickEbayGridOriginalTitle({ anchorTitleAttribute: 'Fixed Running Boards' })).toBe('Fixed Running Boards')
  })
})

describe('resolveEbayPluginItemTitle（采集插件物品页分支）', () => {
  const ORIGINAL = 'Running Boards For 2018-2025 Jeep Wrangler JL 20-26 Gladiator JT 4 Doors'
  const TRANSLATED = '适用于 2018-2025 Jeep Wrangler JL 的跑板侧踏板'

  it('中文机翻态只认原文浮层与 document.title，JSON-LD 译文不得标已验证', () => {
    const resolved = resolveEbayPluginItemTitle(
      { titleNodePresent: true, documentTitle: `${ORIGINAL} | eBay`, originalOverlayText: ORIGINAL, structuredName: TRANSLATED, domText: TRANSLATED },
      { machineTranslated: true, translatedTitle: TRANSLATED }
    )
    expect(resolved.title).toBe(ORIGINAL)
    expect(resolved.originalTitleVerified).toBe(true)
    expect(resolved.titleSource).toBe('EBAY_STRUCTURED_DATA')
    expect(resolved.translatedTitle).toBe(TRANSLATED)
  })

  it('中文机翻态缺浮层与 document.title 时宁可判未验证，也不把 JSON-LD 译文当原文', () => {
    const resolved = resolveEbayPluginItemTitle(
      { titleNodePresent: true, documentTitle: '', originalOverlayText: '', structuredName: TRANSLATED, domText: TRANSLATED },
      { machineTranslated: true, translatedTitle: TRANSLATED }
    )
    expect(resolved.title).toBe('')
    expect(resolved.originalTitleVerified).toBe(false)
    expect(resolved.titleSource).toBe('UNVERIFIED_PAGE_TEXT')
  })

  it('非机翻态按原文优先级全链回落，JSON-LD 原文可标已验证', () => {
    const resolved = resolveEbayPluginItemTitle({ titleNodePresent: true, documentTitle: '', originalOverlayText: '', structuredName: ORIGINAL, domText: '' })
    expect(resolved.title).toBe(ORIGINAL)
    expect(resolved.originalTitleVerified).toBe(true)
  })

  it('超 80 字符上限一律判不可信：标题清空、未验证、来源降级', () => {
    const polluted = `${ORIGINAL} 显示原刊登标题原文 ${ORIGINAL}`
    expect(polluted.length).toBeGreaterThan(EBAY_TITLE_MAX_LENGTH)
    const resolved = resolveEbayPluginItemTitle({ titleNodePresent: true, originalOverlayText: polluted, documentTitle: polluted })
    expect(resolved.title).toBe('')
    expect(resolved.originalTitleVerified).toBe(false)
    expect(resolved.titleSource).toBe('UNVERIFIED_PAGE_TEXT')
  })

  it('无标题节点（错误/验证页）不认标题；译文与原文相同不重复挂译文', () => {
    const resolved = resolveEbayPluginItemTitle({ titleNodePresent: false, documentTitle: 'Error Page | eBay', structuredName: 'Error Page' })
    expect(resolved.title).toBe('')
    expect(resolved.originalTitleVerified).toBe(false)
    const same = resolveEbayPluginItemTitle({ titleNodePresent: true, originalOverlayText: ORIGINAL }, { translatedTitle: ORIGINAL })
    expect(same.translatedTitle).toBe('')
  })
})

describe('resolveEbayPluginItemTitle 译文列补证（无包裹机翻变体）', () => {
  const ORIGINAL = 'Running Boards For 2018-2025 Jeep Wrangler JL 20-26 Gladiator JT 4 Doors'
  const TRANSLATED = '2018 - 2025 吉普牧马人 JL 20-26 角斗士 JT 4 门踏板-'

  it('机翻态无包裹证据时译文列回落 h1 译文（domText），原文判定不受影响', () => {
    const resolved = resolveEbayPluginItemTitle(
      { titleNodePresent: true, documentTitle: `${ORIGINAL} | eBay`, originalOverlayText: ORIGINAL, structuredName: TRANSLATED, domText: TRANSLATED },
      { machineTranslated: true }
    )
    expect(resolved.title).toBe(ORIGINAL)
    expect(resolved.originalTitleVerified).toBe(true)
    expect(resolved.translatedTitle).toBe(TRANSLATED)
  })

  it('包裹证据优先于 h1 回落；非机翻态不拿 domText 当译文', () => {
    const wrapped = resolveEbayPluginItemTitle(
      { titleNodePresent: true, originalOverlayText: ORIGINAL, domText: TRANSLATED },
      { machineTranslated: true, translatedTitle: '包裹译文' }
    )
    expect(wrapped.translatedTitle).toBe('包裹译文')
    const en = resolveEbayPluginItemTitle({ titleNodePresent: true, originalOverlayText: ORIGINAL, domText: ORIGINAL })
    expect(en.translatedTitle).toBe('')
  })

  it('h1 与原文相同不挂译文；未验证时译文列仍保留供排查', () => {
    const same = resolveEbayPluginItemTitle({ titleNodePresent: true, originalOverlayText: ORIGINAL, domText: ORIGINAL }, { machineTranslated: true })
    expect(same.translatedTitle).toBe('')
    const unverified = resolveEbayPluginItemTitle({ titleNodePresent: true, structuredName: TRANSLATED, domText: TRANSLATED }, { machineTranslated: true })
    expect(unverified.title).toBe('')
    expect(unverified.translatedTitle).toBe(TRANSLATED)
  })
})
