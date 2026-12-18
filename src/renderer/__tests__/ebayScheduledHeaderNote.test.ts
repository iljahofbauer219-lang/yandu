import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-12-18 19:07 截图，红框＝删除靶、黄框＝搬到红框位置）：
 * 「本地定时发布」标题行右侧的说明小字（产品图 · 英中标题 · …）删除，
 * 「正在后台更新 eBay 草稿核实结果，当前商品可继续操作。」改渲染到该位置（与标题同一行）；
 * 提示背后的后台核实状态与触发条件不变，原上方位置不留空行。
 */
const app = readFileSync(path.join(__dirname, '..', 'App.tsx'), 'utf8')
const css = readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8')

const sectionStart = app.indexOf('<section className="ebay-scheduled-publish">')
const headerStart = app.indexOf('<header>', sectionStart)
const headerEnd = app.indexOf('</header>', headerStart)
const beforeHeader = app.slice(sectionStart, headerStart)
const header = app.slice(headerStart, headerEnd)

describe('本地定时发布标题行 · 红框说明小字已删', () => {
  it('说明小字文案在源码中不再出现', () => {
    expect(sectionStart).toBeGreaterThan(-1)
    expect(app).not.toContain('产品图 · 英中标题')
    expect(header).not.toContain('<small>')
  })
  it('只服务该小字的死样式一并清理，标题与动作按钮样式不动', () => {
    expect(css).not.toContain('.ebay-scheduled-publish>header small')
    expect(css).toContain('.ebay-scheduled-publish>header b{font-size:13px')
    expect(css).toContain('.ebay-scheduled-head-actions{margin-left:auto')
  })
})

describe('后台核实提示 · 渲染在标题行原小字位置', () => {
  it('提示在 header 内、位于标题之后与动作按钮之前', () => {
    expect(headerStart).toBeGreaterThan(sectionStart)
    expect(header).toContain('<b>本地定时发布</b>')
    const note = header.indexOf('ebay-scheduled-refresh-note')
    const actions = header.indexOf('ebay-scheduled-head-actions')
    expect(note).toBeGreaterThan(header.indexOf('<b>本地定时发布</b>'))
    expect(note).toBeLessThan(actions)
    expect(header).toContain('正在后台更新 eBay 草稿核实结果，当前商品可继续操作。')
  })
  it('触发条件与无障碍角色不变（refreshing 才渲染、role=status）', () => {
    expect(header).toContain("publishDraftVerification.status==='refreshing'")
    expect(header).toContain('role="status"')
  })
  it('原上方位置不再渲染该提示，后台更新失败提示仍留在原位', () => {
    expect(beforeHeader).not.toContain('ebay-scheduled-refresh-note')
    expect(beforeHeader).toContain('后台更新失败，当前保留上次成功核实结果')
  })
  it('「全选自动发布」「时间设置」两个按钮零改动', () => {
    expect(header).toContain('>全选自动发布</button>')
    expect(header).toContain('>时间设置</button>')
  })
})
