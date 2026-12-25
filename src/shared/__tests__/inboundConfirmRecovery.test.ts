import { describe, expect, it } from 'vitest'
import { isAlreadyConfirmedInboundError } from '../inboundConfirmRecovery'

describe('isAlreadyConfirmedInboundError（确认自愈判定）', () => {
  it('服务端 INBOUND_NOT_PENDING 码命中', () => {
    expect(isAlreadyConfirmedInboundError({ status: 400, code: 'INBOUND_NOT_PENDING', message: '仅待确认产品可确认入库' })).toBe(true)
  })

  it('仅中文消息（码丢失场景）命中', () => {
    expect(isAlreadyConfirmedInboundError(new Error('仅待确认产品可确认入库'))).toBe(true)
  })

  it('其他错误不命中', () => {
    expect(isAlreadyConfirmedInboundError({ code: 'INBOUND_GATE', message: '已下架商品请先恢复后再确认入库' })).toBe(false)
    expect(isAlreadyConfirmedInboundError(new Error('FOREIGN KEY constraint failed.'))).toBe(false)
    expect(isAlreadyConfirmedInboundError(null)).toBe(false)
    expect(isAlreadyConfirmedInboundError(undefined)).toBe(false)
    expect(isAlreadyConfirmedInboundError('仅待确认产品可确认入库')).toBe(false)
  })
})