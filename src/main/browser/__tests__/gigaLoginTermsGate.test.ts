import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 根因（2026-12-18 现网取证）：大健云仓登录页的 Login Now 按钮在「I have read and agree to terms and
 * conditions of the Privacy Policy」未勾时是 disabled，而 fillActiveLogin ①按钮候选按 visible 过滤
 * （disabled 被排除，等于永远找不到登录按钮）②文案正则只认 ^login$ 认不出 Login Now ③从不勾条款复选框，
 * 于是自动登录必然点不动，会话只能靠人工恢复。
 */
const ws = readFileSync(path.resolve(process.cwd(), 'src/main/browser/BrowserWorkspace.ts'), 'utf8')
const seg = ws.split('async fillActiveLogin(')[1]?.split('private splashEbayLoading(')[0] ?? ''

describe('凭据填充 · 条款勾选与 Login Now 按钮', () => {
  it('守卫锚点可定位', () => {
    expect(seg.length).toBeGreaterThan(500)
  })
  it('登录按钮文案认带 now 后缀的写法（Login Now）', () => {
    expect(seg).toContain('login|log in|sign in|登录|登入')
    expect(seg).toContain('( now)?')
  })
  it('候选按钮不再按 visible 过滤，被禁用的登录按钮也要能被发现', () => {
    expect(seg).toContain('const candidates=[...document.querySelectorAll(\'button,input[type="submit"]\')].filter(element=>element.getClientRects().length>0)')
  })
  it('仅在动作按钮被禁用时才勾选条款/隐私/协议类未勾复选框', () => {
    expect(seg).toContain('if (action && action.disabled)')
    expect(seg).toContain('const termsBox=')
    expect(seg).toContain('terms|privacy|agree|条款|隐私|协议')
    expect(seg).toContain('!box.checked')
  })
  it('勾选条款先于点击登录，按钮仍被禁用时绝不点击', () => {
    expect(seg.indexOf('const termsBox=')).toBeLessThan(seg.indexOf('action.click()'))
    expect(seg).toContain('if (action && !action.disabled) { action.click(); submitted=true; }')
  })
})
