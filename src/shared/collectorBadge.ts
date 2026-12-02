/**
 * 采集插件状态标识与锚点口径（注入脚本内联使用，故不引用模块级常量）：
 * 1) 三态：未采集 / 准备采集（本次勾选待采）/ 已入库（此前已采集）；
 * 2) 锚点：标识固定贴在商品图右上角内侧，绝不夹到视口边缘——
 *    旧实现把坐标 Math.max(6,…) / Math.min(innerWidth-8,…) 夹进视口，
 *    商品滚出视口后标识会脱离商品飞到页面顶部（用户截图红框处的错位）。
 */
export type CollectorBadgeState = 'uncollected' | 'selected' | 'collected'
export type CollectorBadgeTone = 'idle' | 'selected' | 'collected'

export interface CollectorBadgeView {
  icon: string
  label: string
  title: string
  tone: CollectorBadgeTone
  className: string
}

export interface CollectorBadgeRect {
  top: number
  left: number
  right: number
  bottom: number
  width: number
  height: number
}

export interface CollectorBadgeAnchor {
  top: number
  left: number
}

export function collectorBadgeState(
  url: string,
  selected: { has(value: string): boolean },
  collected: { has(value: string): boolean }
): CollectorBadgeState {
  if (collected.has(url)) return 'collected'
  if (selected.has(url)) return 'selected'
  return 'uncollected'
}

export function collectorBadgeView(state: CollectorBadgeState): CollectorBadgeView {
  if (state === 'collected') {
    return { icon: '📥', label: '已入库', title: '该商品已采集入库，无需重复采集', tone: 'collected', className: 'is-collected' }
  }
  if (state === 'selected') {
    return { icon: '✓', label: '准备采集', title: '已选择采集，点击可取消选择', tone: 'selected', className: 'is-selected' }
  }
  return { icon: '🤖', label: '未采集', title: '尚未采集，点击加入采集清单', tone: 'idle', className: 'is-uncollected' }
}

export function collectorBadgeAnchor(
  rect: CollectorBadgeRect,
  viewport: { width: number; height: number }
): CollectorBadgeAnchor | null {
  if (!rect || !(rect.width > 40) || !(rect.height > 40)) return null
  if (rect.bottom <= 0 || rect.top >= viewport.height || rect.right <= 0 || rect.left >= viewport.width) return null
  return { top: rect.top + 8, left: rect.right - 8 }
}

/** 两处注入脚本共用的标识样式：未采集蓝、准备采集红、已入库绿，卡片描边同步区分 */
export const COLLECTOR_BADGE_CSS = [
  '#cross-border-collector-overlay{position:fixed!important;z-index:2147483646!important;inset:0!important;width:0!important;height:0!important;overflow:visible!important;pointer-events:none!important}',
  '.cross-border-collector-select{position:fixed!important;z-index:2147483647!important;transform:translateX(-100%)!important;padding:6px 9px!important;border:2px solid #fff!important;border-radius:8px!important;color:#fff!important;background:#4f92cf!important;box-shadow:0 4px 14px rgba(30,91,145,.35)!important;font:700 12px/1 sans-serif!important;white-space:nowrap!important;pointer-events:auto!important;cursor:pointer!important}',
  '.cross-border-collector-select.is-uncollected{background:#4f92cf!important}',
  '.cross-border-collector-select.is-selected{background:#e5484d!important}',
  '.cross-border-collector-select.is-collected{background:#2f9e44!important}',
  '.cross-border-collector-card-active{outline:3px solid #e79500!important;outline-offset:-3px!important;border-radius:12px!important}',
  '.cross-border-collector-card-collected{outline:3px solid #2f9e44!important;outline-offset:-3px!important;border-radius:12px!important}',
  '.cross-border-collector-select.cross-border-collector-current{top:auto!important;left:auto!important;right:24px!important;bottom:24px!important;transform:none!important;padding:14px 18px!important}'
].join('')
