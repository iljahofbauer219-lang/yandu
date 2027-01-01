import { useEffect, useState } from 'react'
import type { NavItem } from '../data/_topNav'
import { useAuth } from '../auth/AuthContext'

interface Props {
  items: NavItem[]
  /** 部署基路径（如 /nav/）：品牌回首页、工具专页链接都以它为根 */
  base: string
  /** 当前所在专页，按钮加浅橙光环 */
  active?: 'tools' | 'ai-apps'
  /** 当前高亮的子导航 key */
  activeKey?: string
  onOpenTools: () => void
  /** 「首页」站内 SPA 跳回首页（base 指向的部署根） */
  onHome: () => void
  /** 子页与账户入口跳转（不传时退化为普通链接） */
  onNavigate?: (key: string) => void
}

const SUB_LINKS: { key: string; label: string }[] = [
  { key: 'learn', label: '学习网' },
  { key: 'news', label: '最新跨境资讯' },
  { key: 'mechanism', label: '平台机制' },
  { key: 'video', label: '视频学习' },
  { key: 'submit', label: '网址投稿' },
  { key: 'pricing', label: '会员套餐' },
]

function ToolboxIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M3 13h18" />
      <path d="M10 13v2h4v-2" />
    </svg>
  )
}

function SparkleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
      <path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z" />
    </svg>
  )
}

export function TopNav({ items, base, active, activeKey, onOpenTools, onHome, onNavigate }: Props) {
  const onTools = active === 'tools' || activeKey === 'tools'
  const onAiApps = active === 'ai-apps' || activeKey === 'ai-apps'
  const { user, logout, changePassword, canAccessAdmin } = useAuth()
  const [cpOpen, setCpOpen] = useState(false)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [cpBusy, setCpBusy] = useState(false)
  const [cpError, setCpError] = useState('')
  const [toast, setToast] = useState('')

  const closeCp = () => {
    if (cpBusy) return
    setCpOpen(false)
    setOldPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setCpError('')
  }

  useEffect(() => {
    if (!cpOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeCp() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cpOpen, cpBusy])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(t)
  }, [toast])

  const submitChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setCpError('')
    if (newPassword.length < 8 || newPassword.length > 72) {
      setCpError('新密码长度须为 8–72 位')
      return
    }
    if (newPassword !== confirmPassword) {
      setCpError('两次输入的新密码不一致')
      return
    }
    setCpBusy(true)
    try {
      await changePassword(oldPassword, newPassword)
      setCpOpen(false)
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setToast('密码已修改，本机保持登录，其他设备已退出')
    } catch (err) {
      setCpError(err instanceof Error ? err.message : '修改密码失败，请稍后重试')
    } finally {
      setCpBusy(false)
    }
  }

  const go = (e: React.MouseEvent, key: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    if (key === 'home') onHome()
    else if (key === 'tools') onOpenTools()
    else onNavigate?.(key)
  }

  return (
    <>
      <header className="yd-top">
        <div className="yd-top-inner">
          <a className="yd-brand" href={base} title="砚都跨境导航" onClick={(e) => go(e, 'home')}>
            <span className="yd-brand-mark" aria-hidden="true">⛵</span>
            <b>砚都跨境导航</b>
          </a>
          {items.map((it) => (
            <a key={it.label} className="yd-home" href={base} onClick={(e) => { e.preventDefault(); onHome() }}>
              {it.label}
            </a>
          ))}
          <div className="yd-actions">
            <a
              className={`yd-btn yd-btn--solid${onTools ? ' is-current' : ''}`}
              href={`${base}tools/`}
              aria-current={onTools ? 'page' : undefined}
              title="跨境工具"
              onClick={(e) => go(e, 'tools')}
            >
              <ToolboxIcon />
              跨境工具
            </a>
            <a
              className={`yd-btn yd-btn--soft yd-btn--ai${onAiApps ? ' is-current' : ''}`}
              href={`${base}ai-apps/`}
              aria-current={onAiApps ? 'page' : undefined}
              title="AI应用"
              onClick={(e) => go(e, 'ai-apps')}
            >
              <SparkleIcon />
              AI应用
            </a>
            {user ? (
              <span className="yd-user-box">
                <a
                  className="yd-user-name"
                  href={`${base}submit/`}
                  title={`${user.phone}（点击查看我的投稿）`}
                  onClick={(e) => go(e, 'submit')}
                >
                  {user.nickname || user.phone}
                </a>
                <button type="button" className="yd-logout" onClick={() => { setCpError(''); setCpOpen(true) }}>修改密码</button>
                <button type="button" className="yd-logout" onClick={() => { logout(); onHome() }}>
                  退出
                </button>
              </span>
            ) : (
              <a
                className={`yd-btn yd-btn--soft${activeKey === 'login' ? ' is-current' : ''}`}
                href={`${base}login/`}
                onClick={(e) => go(e, 'login')}
              >
                登录 / 注册
              </a>
            )}
          </div>
        </div>
      </header>
      <nav className="yd-subnav" aria-label="平台功能">
        <div className="yd-subnav-inner">
          {SUB_LINKS.map((it) => (
            <a
              key={it.key}
              className={`yd-subnav-link${activeKey === it.key ? ' is-active' : ''}`}
              href={`${base}${it.key}/`}
              aria-current={activeKey === it.key ? 'page' : undefined}
              onClick={(e) => go(e, it.key)}
            >
              {it.label}
            </a>
          ))}
          {canAccessAdmin && (
            <a
              className={`yd-subnav-link yd-subnav-link--admin${activeKey === 'admin' ? ' is-active' : ''}`}
              href={`${base}admin/`}
              aria-current={activeKey === 'admin' ? 'page' : undefined}
              onClick={(e) => go(e, 'admin')}
            >
              后台管理
            </a>
          )}
        </div>
      </nav>
      {cpOpen && (
        <div className="yd-modal-mask" onClick={closeCp}>
          <div className="yd-modal-card" role="dialog" aria-modal="true" aria-labelledby="yd-cp-title" onClick={(e) => e.stopPropagation()}>
            <div className="yd-modal-head">
              <h3 className="yd-modal-title" id="yd-cp-title">修改密码</h3>
              <button type="button" className="yd-modal-close" aria-label="关闭" onClick={closeCp}>×</button>
            </div>
            <p className="yd-modal-tip">修改成功后本机自动保持登录，其他设备上的旧登录状态将全部失效。</p>
            {cpError && <div className="yd-alert yd-alert--error" role="alert">{cpError}</div>}
            <form className="yd-form" onSubmit={submitChangePassword}>
              <label className="yd-field">
                <span>当前密码</span>
                <input className="yd-input" type="password" autoComplete="current-password" required value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} placeholder="请输入当前登录密码" />
              </label>
              <label className="yd-field">
                <span>新密码（8–72 位）</span>
                <input className="yd-input" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="8–72 位新密码" />
              </label>
              <label className="yd-field">
                <span>确认新密码</span>
                <input className="yd-input" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="再次输入新密码" />
              </label>
              <div className="yd-actions-row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="yd-btn yd-btn--soft" onClick={closeCp} disabled={cpBusy}>取消</button>
                <button type="submit" className="yd-btn yd-btn--solid" disabled={cpBusy}>{cpBusy ? '提交中…' : '确认修改'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="yd-toast" role="status">{toast}</div>}
    </>
  )
}
