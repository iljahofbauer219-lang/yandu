import type { NavItem } from '../data/_topNav'

interface Props {
  items: NavItem[]
  /** 部署基路径（如 /nav/）：品牌回首页、工具专页链接都以它为根 */
  base: string
  /** 当前所在专页，按钮加浅橙光环 */
  active?: 'tools'
  onOpenTools: () => void
  /** 「首页」站内 SPA 跳回首页（base 指向的部署根） */
  onHome: () => void
}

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

export function TopNav({ items, base, active, onOpenTools, onHome }: Props) {
  const onTools = active === 'tools'
  return (
    <header className="yd-top">
      <div className="yd-top-inner">
        <a className="yd-brand" href={base} title="砚都跨境导航">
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
            onClick={(e) => {
              e.preventDefault()
              onOpenTools()
            }}
          >
            <ToolboxIcon />
            跨境工具
          </a>
          <button type="button" className="yd-btn yd-btn--soft" title="AI应用">
            <SparkleIcon />
            AI应用
          </button>
        </div>
      </div>
    </header>
  )
}
