type UpdateLogger = {
  debug?: (message: string) => void
  info?: (message: unknown) => void
  warn?: (message: unknown) => void
  error?: (message: unknown) => void
}

export function formatDownloadProgress(progress: { transferred: number; total: number; bytesPerSecond: number }): string {
  return `[updater] 下载进度 ${progress.transferred}/${progress.total} bytes（${progress.bytesPerSecond} bytes/s）`
}

export function updateTransportFromLog(message: string): 'differential-attempt' | 'full-fallback' | 'unknown' {
  if (message.includes('Cannot download differentially, fallback to full download')) return 'full-fallback'
  if (message.includes('Download block maps')) return 'differential-attempt'
  return 'unknown'
}

export function attachUpdaterDiagnostics(
  updater: { logger: UpdateLogger | null },
  writeLog: (message: string) => void = message => console.log(message)
): void {
  const original = updater.logger
  const logger: UpdateLogger = {}
  for (const level of ['debug', 'info', 'warn', 'error'] as const) {
    logger[level] = (message: unknown) => {
      const text = String(message)
      writeLog(`[updater] ${updateTransportFromLog(text)} ${text}`)
      original?.[level]?.call(original, text)
    }
  }
  updater.logger = logger
}
