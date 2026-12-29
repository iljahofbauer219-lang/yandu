import { describe, expect, it, vi } from 'vitest'
import { isSupplyRiskControlError, runPacedBatchReread } from '../supplyRereadBatch'

const noSleep = async () => undefined

describe('限速小批重读编排：串行限速、去重、遇 LOGIN/VERIFY 立即停止', () => {
  it('URL 去重后严格串行执行并按间隔 sleep', async () => {
    const active: string[] = []
    let inFlight = 0
    let maxInFlight = 0
    const sleep = vi.fn(async () => undefined)
    const reread = vi.fn(async (url: string) => {
      inFlight += 1; maxInFlight = Math.max(maxInFlight, inFlight)
      await Promise.resolve()
      inFlight -= 1
      active.push(url)
      return { url }
    })
    const summary = await runPacedBatchReread(['u1', 'u1', 'u2', 'u3'], reread, { itemDelayMs: 4000, batchSize: 2, batchDelayMs: 9000, sleep })
    expect(active).toEqual(['u1', 'u2', 'u3'])
    expect(maxInFlight).toBe(1)
    expect(summary.total).toBe(3)
    expect(summary.succeeded).toBe(3)
    expect(summary.stoppedByRiskControl).toBe(false)
    expect(sleep).toHaveBeenCalledWith(4000)
    expect(sleep).toHaveBeenCalledWith(9000)
  })

  it('遇到 LOGIN 报错立即停止剩余批次且提示在大健云仓采集会话处理（不指向 IE浏览）', async () => {
    const reread = vi.fn(async (url: string) => {
      if (url === 'u2') throw new Error('大健云仓登录状态已失效，请先在大健云仓采集会话中完成登录后重试')
      return {}
    })
    const summary = await runPacedBatchReread(['u1', 'u2', 'u3', 'u4'], reread, { sleep: noSleep })
    expect(reread).toHaveBeenCalledTimes(2)
    expect(summary.stoppedByRiskControl).toBe(true)
    expect(summary.succeeded).toBe(1)
    expect(summary.failed).toBe(1)
    expect(summary.remaining).toBe(2)
    expect(summary.stopReason).toContain('大健云仓')
    expect(summary.stopReason).toContain('采集会话')
    expect(summary.stopReason).not.toContain('IE浏览')
  })

  it('遇到 VERIFY 报错（含英文 IPC 包装）同样风控即停，普通网络错误则不中断整批', async () => {
    const verifyReread = vi.fn(async (url: string) => {
      if (url === 'u1') throw new Error("Error invoking remote method 'candidate:reread': Error: 大健云仓要求安全验证，请先在 IE浏览 中打开该商品页人工完成验证后重试")
      return {}
    })
    const stopped = await runPacedBatchReread(['u1', 'u2', 'u3'], verifyReread, { sleep: noSleep })
    expect(stopped.stoppedByRiskControl).toBe(true)
    expect(stopped.remaining).toBe(2)
    expect(verifyReread).toHaveBeenCalledTimes(1)

    const netReread = vi.fn(async (url: string) => {
      if (url === 'u1') throw new Error('net::ERR_CONNECTION_RESET')
      return {}
    })
    const continued = await runPacedBatchReread(['u1', 'u2'], netReread, { sleep: noSleep })
    expect(continued.stoppedByRiskControl).toBe(false)
    expect(continued.succeeded).toBe(1)
    expect(continued.failed).toBe(1)
    expect(netReread).toHaveBeenCalledTimes(2)
  })

  it('isSupplyRiskControlError 识别三类风控码/中文短语且不误判普通超时', () => {
    expect(isSupplyRiskControlError('SUPPLY_VERIFY_REQUIRED')).toBe(true)
    expect(isSupplyRiskControlError('大健云仓登录状态已失效，请先在 IE浏览 中登录大健云仓后重试')).toBe(true)
    expect(isSupplyRiskControlError('大健云仓要求安全验证，请先在 IE浏览 中打开该商品页人工完成验证后重试')).toBe(true)
    expect(isSupplyRiskControlError('TimeoutError: Timeout awaiting')).toBe(false)
  })
})
