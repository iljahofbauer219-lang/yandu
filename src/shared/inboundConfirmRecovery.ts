/** 确认入库自愈判定：服务端已 CONFIRMED（上次本地物化中断）时重试应取真值物化而非报错。 */
export function isAlreadyConfirmedInboundError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const candidate = error as { code?: unknown; message?: unknown }
  if (candidate.code === 'INBOUND_NOT_PENDING') return true
  return typeof candidate.message === 'string' && candidate.message.includes('仅待确认产品可确认入库')
}