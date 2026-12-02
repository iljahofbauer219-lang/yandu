import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildGigaExpiryMessage } from '../../shared/gigaSession'
import { friendlySupplyError } from '../friendlyError'

/**
 * 站点失效（站点响应头回 X-ORI-Redirect + 弹原生 alert）在用户侧的落点：
 * 中文全文 + 重新登录动作 + 会话徽标翻转；主进程自愈成功后再把徽标翻回会话有效。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const preload = readFileSync(path.resolve(process.cwd(), 'src/preload/preload.ts'), 'utf8')
const globals = readFileSync(path.resolve(process.cwd(), 'src/renderer/global.d.ts'), 'utf8')
const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')

const NOTICE_MESSAGE = buildGigaExpiryMessage(
  'PAGE_EXPIRED',
  'https://www.gigab2b.com/index.php?route=product/category&product_category_id=10065',
  'https://www.gigab2b.com/index.php?route=common/home'
)

describe('站点会话失效的用户侧呈现与自动恢复', () => {
  it('站点失效文案不会被误判成砚都应用会话过期', () => {
    const result = friendlySupplyError(NOTICE_MESSAGE, '大健云仓')
    expect(result.kind).toBe('login')
    expect(result.text).toContain('重新登录大健云仓')
    expect(result.text).not.toContain('重新登录砚都跨境')
  })

  it('preload 与类型声明暴露失效事件订阅', () => {
    expect(preload).toContain('onGigaPageExpired')
    expect(preload).toContain("ipcRenderer.on('browser:giga-page-expired'")
    expect(globals).toContain('onGigaPageExpired')
  })

  it('渲染层订阅失效事件：翻转会话徽标并给中文横幅与重新登录动作', () => {
    expect(app).toContain('onGigaPageExpired')
    expect(app).toContain('重新登录大健云仓')
    expect(app).toContain("loginStatus:'OFFLINE'")
    expect(app).toContain('setError(notice.message)')
  })

  it('失效提示用全中文并带上目标与实际停留地址', () => {
    expect(NOTICE_MESSAGE).toContain('重新登录大健云仓')
    expect(NOTICE_MESSAGE).toContain('https://www.gigab2b.com/index.php?route=common/home')
    expect(NOTICE_MESSAGE).not.toContain('Page expired')
  })

  it('主进程注册看门狗自愈钩子：先刷新页面，再按已存凭据重登', () => {
    expect(main).toContain('onGigaRecovery')
    expect(main).toContain('restoreGigaSession')
  })

  it('自愈成功事件到达时收起失效提示并把徽标翻回会话有效', () => {
    expect(app).toContain('notice.restored')
    expect(app).toContain("loginStatus:'ONLINE'")
    expect(app).toContain('大健云仓会话已恢复')
  })

  it('导航成功即视为会话已恢复：收起失效提示并把徽标翻回会话有效', () => {
    expect(app).toContain('markGigaSessionRestored')
    expect(app).toContain("loginStatus:'ONLINE'")
    expect(app.split('markGigaSessionRestored').length - 1).toBeGreaterThanOrEqual(2)
  })

  it('失效识别不再走导航报错里的技术码（改由响应头看门狗驱动）', () => {
    expect(app).not.toContain('GIGA_PAGE_EXPIRED')
  })
})
