import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const appSource = readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')
const openSupplyLoginBlock = appSource.slice(appSource.indexOf('const openSupplyLogin ='), appSource.indexOf('// 行内单行区只放短摘要'))

describe('大健云仓重读登录/验证引导落点守卫', () => {
  it('openSupplyLogin 打开专属会话登录页后同步 supplyGroup 与 activeWarehouse，保证 GIGACLOUD 页签可见', () => {
    expect(openSupplyLoginBlock).toContain("await window.desktop.browser.openSupply(warehouseCode, url)")
    expect(openSupplyLoginBlock).toContain("setPage('tasks'); setPlatform('1688'); setSupplyGroup(warehouseCode); setActiveWarehouse(warehouseCode)")
  })

  it('verify 模态对大健云仓提供「去大健云仓会话处理」按钮并复用专属会话打开', () => {
    expect(appSource).toContain('去大健云仓会话处理')
    expect(appSource).toContain('openSupplySessionHome')
    expect(appSource).not.toContain('命中登录失效/安全验证立即停止剩余批次并引导去 IE浏览 处理')
  })
})
