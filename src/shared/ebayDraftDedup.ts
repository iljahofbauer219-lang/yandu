import { buildEbayDraftContinueUrl, type EbayPublishRef } from './ebayListingTarget'

/**
 * eBay 草稿去重：同一个本地产品在 eBay 草稿栏只允许存在一条草稿。
 * 判据只用「草稿栏真身」——标题 + 草稿号 + eBay 自带的续作链接，
 * 不用本地推断，避免同一产品被开两次新建页落成两条草稿。
 */

/** eBay 草稿栏一行（后台视图刮取结果） */
export interface EbayDraftRow {
  /** eBay 草稿号；草稿栏未暴露时为空串 */
  draftId: string
  title: string
  quantity: number | null
  /** eBay 草稿栏自带的「继续完成草稿」链接，原样使用（自造 URL 参数名 eBay 不认，会另起新草稿） */
  href: string
  /** 「上次更新」列原文，供人工核对用 */
  updatedText: string
  /** 草稿栏默认按上次更新倒序，序号小＝更新更近 */
  order: number
}

/** 标题归一：与页内扫描同一口径（折叠空白、忽略大小写） */
export function normalizeEbayDraftTitle(title: string): string {
  return String(title || '').replace(/\s+/g, ' ').trim().toLowerCase()
}

/**
 * 同标题判定：完全一致算命中；eBay 列表页会截断标题（且 eBay 标题上限 80 字符，
 * 本地标题更长时草稿栏只显示前段），此时「草稿栏行标题＝目标标题的前缀」且够长（≥24 字符）也算命中。
 * 方向是单向的：行标题比目标更长说明是别的产品（eBay 侧标题被补写），不算命中。
 */
export function ebayDraftTitleMatches(rowTitle: string, targetTitle: string): boolean {
  const row = normalizeEbayDraftTitle(rowTitle).replace(/(?:\.{3}|…)$/, '').trim()
  const target = normalizeEbayDraftTitle(targetTitle)
  if (!row || !target) return false
  if (row === target) return true
  if (!target.startsWith(row)) return false
  return row.length >= 24
}

export interface EbayVerifiedPublishDraft {
  localProductId: string
  ref: EbayPublishRef
}

export async function verifyEbayPublishDrafts(
  products: Array<{id: string; title: string; publishRef?: EbayPublishRef | null}>,
  read: () => Promise<{rows: EbayDraftRow[]; pageOk: boolean; reason: string}>
): Promise<EbayVerifiedPublishDraft[]> {
  if (!products.length) return []
  const result = await read()
  if (!result.pageOk) throw new Error(`无法核实 eBay 后台草稿，未将商品加入线上发布，本地内容已保留：${result.reason || '草稿列表未加载完成'}`)
  const verified: EbayVerifiedPublishDraft[] = []
  const rows = [...new Map(result.rows.filter(row => row.draftId).map(row => [row.draftId, row])).values()]
  for (const product of products) {
    if (product.publishRef?.kind === 'listing') continue
    const trackedId = product.publishRef?.kind === 'draft' ? product.publishRef.id : ''
    // 未跟踪草稿号时按标题认：eBay 列表会截断标题，严格相等会把「还在的草稿」认成没有
    const candidates = rows.filter(row => trackedId ? row.draftId === trackedId : ebayDraftTitleMatches(row.title, product.title))
    if (candidates.length !== 1) continue
    const match = candidates[0]
    const owners = products.filter(item => item.publishRef?.kind === 'draft' && item.publishRef.id === match.draftId)
    if (trackedId ? owners.length !== 1 : owners.length || products.filter(item => item.publishRef?.kind !== 'listing' && ebayDraftTitleMatches(match.title, item.title)).length !== 1) continue
    verified.push({localProductId: product.id, ref: {kind: 'draft', id: match.draftId, url: match.href}})
  }
  return verified
}

export interface EbayDraftChoice {
  action: 'reuse' | 'create'
  /** 复用的草稿号；空串表示只拿到续作链接、没拿到草稿号 */
  draftId: string
  /** 复用的续作链接（原样交给 eBay） */
  url: string
  reason: string
  matched: EbayDraftRow[]
}

/**
 * 复用判定：先认本地已跟踪的草稿号；没有跟踪号时按同标题命中最近的一条（草稿栏倒序）。
 * 一条都没命中才允许新建。
 */
export function chooseEbayDraftForReuse(rows: EbayDraftRow[], targetTitle: string, currentDraftId?: string | null): EbayDraftChoice {
  const matched = rows.filter(row => ebayDraftTitleMatches(row.title, targetTitle))
  if (!matched.length) {
    return { action: 'create', draftId: '', url: '', reason: 'eBay 草稿栏没有同标题草稿，本次新建一个', matched }
  }
  const tracked = currentDraftId ? matched.find(row => row.draftId === currentDraftId) : undefined
  if (tracked) {
    return { action: 'reuse', draftId: tracked.draftId, url: tracked.href, reason: `复用本地已跟踪的 eBay 草稿 ${tracked.draftId}`, matched }
  }
  const newest = matched[0]
  return {
    action: 'reuse',
    draftId: newest.draftId,
    url: newest.href,
    reason: `eBay 草稿栏已存在同标题草稿${newest.draftId ? ` ${newest.draftId}` : ''}，本次继续编辑该草稿，不重复新建`,
    matched
  }
}

/** 同标题的多余草稿（保留 keepDraftId 那条，其余为重复）：供人工确认后清理 */
export function listEbayDuplicateDrafts(rows: EbayDraftRow[], targetTitle: string, keepDraftId?: string | null): EbayDraftRow[] {
  return rows.filter(row => ebayDraftTitleMatches(row.title, targetTitle) && (!keepDraftId || row.draftId !== keepDraftId))
}

/** 落地页反解出的新引用继承上一轮的续作链接：草稿号相同才继承，避免串到别的草稿 */
export function withEbayDraftUrl(next: EbayPublishRef, previous?: EbayPublishRef | null): EbayPublishRef {
  // 草稿 ref 的续作链接落库即归一为 lstng?draftId 形态：sl/list?draft_id 会让 eBay 另起新草稿（双页签根因）
  if (next.kind === 'draft' && /^\d{6,}$/.test(next.id)) return { ...next, url: buildEbayDraftContinueUrl(next.id) }
  if (next.url) return next
  if (!previous?.url) return next
  if (previous.kind !== 'draft' || next.kind !== 'draft') return next
  if (previous.id && next.id && previous.id !== next.id) return next
  return { ...next, url: previous.url }
}

/**
 * 同产品在飞门禁（single-flight）：同一个键并发进来时只跑一次任务，后到的调用复用同一份进行中的结果。
 * 没有这道门禁时，调度器到点与手动点击同时触发会各读一次草稿栏、各判一次「可新建」，
 * 于是同一个产品在 eBay 草稿栏落成两条草稿——正是本轮要根除的重复。
 */
export function createEbaySingleFlight<T>() {
  const inflight = new Map<string, Promise<T>>()
  const release = (key: string, promise: Promise<T>) => {
    if (inflight.get(key) === promise) inflight.delete(key)
  }
  return {
    run(key: string, task: () => Promise<T>): Promise<T> {
      const running = inflight.get(key)
      if (running) return running
      const promise = task()
      inflight.set(key, promise)
      promise.then(() => release(key, promise), () => release(key, promise))
      return promise
    }
  }
}

export function createEbayDraftReadCache<T>(now: () => number = Date.now) {
  const entries = new Map<string, { at: number; read: T }>()
  return {
    get(key: string, maxAgeMs: number): { read: T; fresh: false } | undefined {
      const entry = entries.get(key)
      const at = now()
      if (!entry || maxAgeMs <= 0 || at < entry.at || at - entry.at >= maxAgeMs) return undefined
      return { read: entry.read, fresh: false }
    },
    set(key: string, read: T): { read: T; fresh: true } {
      entries.set(key, { at: now(), read })
      return { read, fresh: true }
    }
  }
}

export interface EbayPublishDraftVerificationState<T> {
  storeId: string
  inputKey: string
  status: 'checking' | 'refreshing' | 'ready' | 'failed'
  rows: T[]
  error: string
}

export function beginEbayPublishDraftCheck<T>(
  current: EbayPublishDraftVerificationState<T>,
  next: { storeId: string; inputKey: string }
): EbayPublishDraftVerificationState<T> {
  const retain = current.storeId === next.storeId && current.inputKey === next.inputKey && (current.status === 'ready' || current.status === 'refreshing')
  return { ...next, status: retain ? 'refreshing' : 'checking', rows: retain ? current.rows : [], error: '' }
}

export function failEbayPublishDraftCheck<T>(
  current: EbayPublishDraftVerificationState<T>,
  next: { storeId: string; inputKey: string },
  error: string
): EbayPublishDraftVerificationState<T> {
  const retain = current.storeId === next.storeId && current.inputKey === next.inputKey && current.status === 'refreshing'
  return { ...next, status: retain ? 'ready' : 'failed', rows: retain ? current.rows : [], error }
}
