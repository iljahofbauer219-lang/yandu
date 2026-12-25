import { useMemo, useState } from 'react'
import { TOP_NAV } from '../data/_topNav'
import { FOOTER } from '../data/_footer'
import { TOOLS, TOOL_CATS } from '../data/_tools'
import { usePublicNav } from '../api/usePublicNav'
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

interface MergedTool { id: string; name: string; url: string; desc: string; cat: string; logo: string }

function toolCatKey(code: string): string {
  if (code.startsWith('tool-')) {
    const short = code.slice(5)
    if (TOOL_CATS.some((c) => c.key === short)) return short
  }
  return code
}


const asset = (p: string, base: string) => (p.startsWith('./') ? base + p.slice(2) : p)

/** 跨境工具专页（方案1：矮头图＋胶囊分类＋首页同款卡片网格，卡片外链官网） */
export function ToolsPage({ base, onBack, onOpenTools, onNavigate }: Props) {
  const [cat, setCat] = useState<string>('all')
  const dbCats = usePublicNav()

  const { cats, allTools } = useMemo(() => {
    const toolCats = TOOL_CATS.map((c) => ({ key: c.key as string, name: c.name }))
    const merged: MergedTool[] = TOOLS.map((t) => ({ ...t }))
    for (const dc of dbCats.filter((c) => c.kind === 'TOOL')) {
      const key = toolCatKey(dc.code)
      if (!toolCats.some((c) => c.key === key)) toolCats.push({ key, name: dc.name })
      for (const s of dc.sites) {
        if (merged.some((t) => t.url === s.url || (t.cat === key && t.name === s.name))) continue
        merged.push({ id: s.id, name: s.name, url: s.url || s.href, desc: s.desc, cat: key, logo: s.logo })
      }
    }
    return { cats: toolCats, allTools: merged }
  }, [dbCats])

  const count = (k: string) => (k === 'all' ? allTools.length : allTools.filter((t) => t.cat === k).length)
  const list = useMemo(() => (cat === 'all' ? allTools : allTools.filter((t) => t.cat === cat)), [cat, allTools])
  const title = cats.find((c) => c.key === cat)?.name || '跨境工具'

  return (
    <div className="app yd">
      <TopNav items={TOP_NAV} base={base} active="tools" activeKey="tools" onOpenTools={onOpenTools} onHome={onBack} onNavigate={onNavigate} />

      {/* 矮头图：沿用首页渐变与航线，左对齐＋面包屑 */}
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
            <b>跨境工具</b>
          </nav>
          <h1>跨境工具</h1>
          <p>精选跨境卖家常用工具，点击卡片直达官网</p>
        </div>
      </section>

      {/* 分类标签：复用首页胶囊样式，页内筛选不改网址 */}
      <nav className="yd-tabs" aria-label="工具分类">
        <div className="yd-tabs-inner">
          {cats.map((c) => (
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

      {/* 卡片网格：与首页一致，外链官网新窗口打开 */}
      <main className="yd-main">
        <div className="yd-head">
          <h2>{title}</h2>
          <span className="yd-head-count">{list.length} 个工具</span>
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
                      onError={(e) => {
                        const el = e.currentTarget
                        el.style.display = 'none'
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
