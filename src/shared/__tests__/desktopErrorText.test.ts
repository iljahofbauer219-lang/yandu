import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { describeDesktopError } from '../desktopErrorText'

describe('IPC 错误中文化', () => {
  it('No handler registered 技术串转中文全文并带通道名与重启指引', () => {
    const text = describeDesktopError(new Error("Error invoking remote method 'warehouse:delisted-pallet': Error: No handler registered for 'warehouse:delisted-pallet'"), '下架产品加载')
    expect(text).toContain('下架产品加载失败')
    expect(text).toContain('warehouse:delisted-pallet')
    expect(text).toContain('未注册')
    expect(text).toContain('重启')
    expect(text).not.toContain('Error invoking')
    expect(text).not.toContain('No handler registered')
  })

  it('超时与会话过期各有中文口径', () => {
    expect(describeDesktopError(new Error('request timeout'), '入库队列加载')).toContain('超时')
    expect(describeDesktopError(new Error('SERVER_SESSION_EXPIRED'), '保存')).toContain('会话已过期')
  })

  it('handler 存在但抛错：剥离 IPC 包装 surfaced 内层真实错误，不误标未注册/误导重启', () => {
    const text = describeDesktopError(new Error("Error invoking remote method 'inbound:confirm': Error: 权限校验失败，请检查网络后重试"), '确认入库')
    expect(text).toContain('确认入库失败')
    expect(text).toContain('权限校验失败')
    expect(text).not.toContain('未注册')
  })

  it('handler 抛英文网络串：映射中文网络口径，不直显英文也不误标未注册', () => {
    const text = describeDesktopError(new Error("Error invoking remote method 'inbound:confirm': Error: ERR_CONNECTION_RESET (-21) loading 'https://114.55.149.192/api/erp/capabilities'"), '确认入库')
    expect(text).not.toContain('未注册')
    expect(text).not.toContain('ERR_CONNECTION_RESET')
    expect(text).toContain('网络')
  })

  it('中文原义错误保留原文并补动作指引', () => {
    const text = describeDesktopError(new Error('数据库尚未初始化'), '删除')
    expect(text).toContain('数据库尚未初始化')
    expect(text).toContain('重试')
  })

  it('空错误走未知错误兜底', () => {
    expect(describeDesktopError({}, '我的货盘加载')).toContain('未知错误')
  })

  it('源码守卫：货盘页面不直显 reason.message', () => {
    const page = readFileSync(path.resolve(process.cwd(), 'src/renderer/erp/PalletWarehousePage.tsx'), 'utf8')
    expect(page).not.toContain('reason.message')
    expect(page).toContain('describeDesktopError')
  })
})
