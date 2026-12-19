import { describe, expect, it } from 'vitest'
import { attachUpdaterDiagnostics, formatDownloadProgress, updateTransportFromLog } from '../updateDiagnostics'

describe('Windows 更新下载诊断', () => {
  it('进度日志保留引擎累计量、总量和速度，不冒充公网实测流量', () => {
    expect(formatDownloadProgress({ transferred: 1024, total: 4096, bytesPerSecond: 512 }))
      .toBe('[updater] 下载进度 1024/4096 bytes（512 bytes/s）')
  })

  it('只从库日志识别差分尝试和全量回退，不凭下载百分比猜差分成功', () => {
    expect(updateTransportFromLog('Download block maps (old: "a", new: "b")')).toBe('differential-attempt')
    expect(updateTransportFromLog('Cannot download differentially, fallback to full download: missing old installer')).toBe('full-fallback')
    expect(updateTransportFromLog('New version downloaded')).toBe('unknown')
  })

  it('接管库日志时保留 debug 等原有输出，并标记差分回退原因', () => {
    const original: string[] = []
    const output: string[] = []
    const updater: any = { logger: {
      debug: (message: string) => original.push(message),
      error: (message: string) => original.push(message)
    } }
    attachUpdaterDiagnostics(updater, message => output.push(message))
    updater.logger.debug('Differential download operations')
    updater.logger.error('Cannot download differentially, fallback to full download: missing old installer')
    expect(original).toHaveLength(2)
    expect(output[0]).toContain('Differential download operations')
    expect(output[1]).toContain('[updater] full-fallback')
    expect(output[1]).toContain('missing old installer')
  })
})
