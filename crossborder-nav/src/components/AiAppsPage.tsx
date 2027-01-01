import { useMemo, useState } from 'react'
import { TOP_NAV } from '../data/_topNav'
import { FOOTER } from '../data/_footer'
import { AI_APPS, AI_CATS } from '../data/_aiApps'
import { TopNav } from './TopNav'
import { RouteArcs } from './RouteArcs'
import { SiteFooter } from './SiteFooter'
import { ArrowUpRight } from './PlatformGrid'

interface Props {
  /** 部署基路径（如 /nav/），用于把 './logos/x' 解析为绝对路径 */
  base: string
  onBack: () => void
  onOpenTools: () => void
  onNavigate?: (key: string) => void
}

const asset = (p: string, base: string) => (p.startsWith('./') ? base + p.slice(2) : p)

/** AI应用专页：与跨境工具页同构（矮头图＋胶囊分类＋卡片网格，卡片外链官网） */
export function AiAppsPage({ base, onBack, onOpenTools, onNavigate }: Props) {
  const [cat, setCat] = useState<string>('all')

  const count = (k: string) => (k === 'all' ? AI_APPS.length : AI_APPS.filter((t) => t.cat === k).length)
  const list = useMemo(() => (cat === 'all' ? AI_APPS : AI_APPS.filter((t) => t.cat === cat)), [cat])
  const title = AI_CATS.find((c) => c.key === cat)?.name || 'AI应用'

  return (
    <div className="app yd">
      <TopNav items={TOP_NAV} base={base} active="ai-apps" activeKey="ai-apps" onOpenTools={onOpenTools} onHome={onBack} onNavigate={onNavigate} />

      <section className="yd-hero yd-subhero">
        <RouteArcs hub={[180, 150]} ends={[[420, 60], [640, 120], [900, 50], [1100, 110]]} />
        <div className="yd-subhero-inner">
          <nav className="yd-crumb" aria-label="面包屑">
            <a
              href={base}
              onClick={(e) => {
                e.preventDefault()
                onBack()
              }}
            >
              首页
            </a>
            <span aria-hidden="true">/</span>
            <b>AI应用</b>
          </nav>
          <h1>AI应用</h1>
          <p>精选全球与中国头部 AI 工具，官网、下载、开发、成品一站直达</p>
        </div>
      </section>

      <nav className="yd-tabs" aria-label="AI应用分类">
        <div className="yd-tabs-inner">
          {AI_CATS.map((c) => (
            <button
              key={c.key}
              type="button"
              className={`yd-tab ${cat === c.key ? 'is-active' : ''}`}
              aria-current={cat === c.key ? 'true' : undefined}
              onClick={() => setCat(c.key)}
            >
              {c.name}
              <i className="yd-tab-count">{count(c.key)}</i>
            </button>
          ))}
        </div>
      </nav>

      <main className="yd-main">
        <div className="yd-head">
          <h2>{title}</h2>
          <span className="yd-head-count">{list.length} 个应用</span>
        </div>
        <ul className="yd-grid">
          {list.map((t) => (
            <li key={t.id}>
              <a className="yd-card" href={t.url} target="_blank" rel="noopener noreferrer" title={t.desc}>
                <span className="yd-logo">
                  {t.logo ? (
                    <img
                      src={asset(t.logo, base)}
                      alt={t.name}
                      loading="lazy"
                      onLoad={(e) => {
                        e.currentTarget.style.display = ''
                      }}
                      onError={(e) => {
                        const el = e.currentTarget
                        el.style.display = 'none'
                        // 部署/构建窗口可能瞬时 404：延迟重试一次再落兜底字
                        if (!el.dataset.retried) {
                          el.dataset.retried = '1'
                          const src = el.getAttribute('src') || ''
                          window.setTimeout(() => {
                            el.src = src + (src.includes('?') ? '&' : '?') + 'r=1'
                          }, 600)
                          return
                        }
                        const fb = el.parentElement?.querySelector('.yd-logo-fallback')
                        if (fb) (fb as HTMLElement).style.display = 'flex'
                      }}
                    />
                  ) : null}
                  <span className="yd-logo-fallback" style={{ display: t.logo ? 'none' : 'flex' }}>
                    {t.name.slice(0, 2)}
                  </span>
                </span>
                <span className="yd-card-body">
                  <span className="yd-card-name">{t.name}</span>
                  <span className="yd-card-desc">{t.desc.trim()}</span>
                </span>
                <ArrowUpRight />
              </a>
            </li>
          ))}
        </ul>
      </main>

      <SiteFooter footer={FOOTER} />
    </div>
  )
}