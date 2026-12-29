const RISK_CONTROL_PATTERN = /SUPPLY_VERIFY_REQUIRED|SUPPLY_LOGIN_REQUIRED|登录状态已失效|要求安全验证/

export function isSupplyRiskControlError(reason: unknown): boolean {
  const text = reason instanceof Error ? `${reason.message} ${(reason as { code?: unknown }).code || ''}` : String(reason ?? '')
  return RISK_CONTROL_PATTERN.test(text)
}

export interface SupplyBatchRereadItemResult {
  url: string
  ok: boolean
  error?: string
}

export interface SupplyBatchRereadSummary {
  total: number
  succeeded: number
  failed: number
  stoppedByRiskControl: boolean
  stopReason: string
  remaining: number
  results: SupplyBatchRereadItemResult[]
}

export interface SupplyBatchRereadOptions {
  itemDelayMs?: number
  batchSize?: number
  batchDelayMs?: number
  sleep?: (ms: number) => Promise<void>
}

/**
 * 限速小批重读：URL 去重保序、严格串行；每满 batchSize 后下一项前用 batchDelayMs，其余相邻项用 itemDelayMs；
 * 命中登录失效/安全验证立即中止剩余项并在 stopReason 中引导去大健云仓采集会话/对应供应采集视图处理。
 */
export async function runPacedBatchReread(
  urls: readonly string[],
  rereadOne: (url: string) => Promise<unknown>,
  options: SupplyBatchRereadOptions = {}
): Promise<SupplyBatchRereadSummary> {
  const itemDelayMs = options.itemDelayMs ?? 4000
  const batchSize = Math.max(1, options.batchSize ?? 3)
  const batchDelayMs = options.batchDelayMs ?? 9000
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)))
  const uniqueUrls = [...new Set(urls.filter(url => typeof url === 'string' && url.length > 0))]
  const results: SupplyBatchRereadItemResult[] = []
  let succeeded = 0
  let failed = 0
  let stoppedByRiskControl = false
  let stopReason = ''

  for (let index = 0; index < uniqueUrls.length; index += 1) {
    if (index > 0) await sleep(index % batchSize === 0 ? batchDelayMs : itemDelayMs)
    const url = uniqueUrls[index]!
    try {
      await rereadOne(url)
      succeeded += 1
      results.push({ url, ok: true })
    } catch (reason) {
      failed += 1
      const message = reason instanceof Error ? reason.message : String(reason)
      results.push({ url, ok: false, error: message })
      if (isSupplyRiskControlError(reason)) {
        stoppedByRiskControl = true
        stopReason = `${message}（请先在大健云仓采集会话或对应供应采集视图中完成登录/安全验证后再重试）`
        break
      }
    }
  }

  const attempted = succeeded + failed
  return { total: uniqueUrls.length, succeeded, failed, stoppedByRiskControl, stopReason, remaining: uniqueUrls.length - attempted, results }
}
