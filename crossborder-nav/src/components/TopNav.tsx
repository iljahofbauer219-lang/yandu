import type { NavItem } from '../data/_topNav'
import { useAuth } from '../auth/AuthContext'

interface Props {
  items: NavItem[]
  /** 部署基路径（如 /nav/）：品牌回首页、工具专页链接都以它为根 */
  base: string
  /** 当前所在专页，按钮加浅橙光环 */
  active?: 'tools'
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
  const { user, logout, canAccessAdmin } = useAuth()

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
            <button type="button" className="yd-btn yd-btn--soft yd-btn--ai" title="AI应用">
              <SparkleIcon />
              AI应用
            </button>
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
    </>
  )
}
