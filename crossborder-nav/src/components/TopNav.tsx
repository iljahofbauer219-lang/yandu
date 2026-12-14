import type { NavItem } from '../data/_topNav'

interface Props {
  items: NavItem[]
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

export function TopNav({ items }: Props) {
  return (
    <nav className="top-nav">
      <div className="top-nav-inner">
        <a className="top-nav-brand" href="./" title="砚都跨境导航">
          <span className="top-nav-brand-icon">⛵</span>
          <span className="top-nav-brand-text">砚都跨境导航</span>
        </a>
        <ul className="top-nav-list">
          {items.map((it) => (
            <li key={it.href} className="top-nav-item">
              <a href={it.href} target="_blank" rel="noopener noreferrer">
                {it.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="top-nav-actions">
          <button type="button" className="nav-action-btn nav-action-btn--solid" title="跨境工具">
            <ToolboxIcon />
            <span className="btn-label">跨境工具</span>
          </button>
          <button type="button" className="nav-action-btn nav-action-btn--soft" title="AI应用">
            <SparkleIcon />
            <span className="btn-label">AI应用</span>
          </button>
        </div>
      </div>
    </nav>
  )
}
