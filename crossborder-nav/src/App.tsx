import { useEffect, useMemo, useState } from 'react'
import { TOP_NAV } from './data/_topNav'
import { HOT_SEARCH } from './data/_hotSearch'
import { REGIONS } from './data/_regions'
import { ALL_SITES } from './data/_sites'
import { TOPICS } from './data/_topics'
import { FOOTER } from './data/_footer'
import { findDetailBySlug } from './data/_platformDetails'
import { TopNav } from './components/TopNav'
import { SearchBar } from './components/SearchBar'
import { PlatformGrid } from './components/PlatformGrid'
import { TopicList } from './components/TopicList'
import { SiteFooter } from './components/SiteFooter'
import { PlatformDetailPage } from './components/PlatformDetailPage'
import { RouteArcs } from './components/RouteArcs'
import { ToolsPage } from './components/ToolsPage'

// ===== 迷你路由：/nav/platform/{slug} → 详情页，/nav/tools/ → 跨境工具专页，其余 → 首页 =====
type Route =
  | { page: 'home' }
  | { page: 'platform'; slug: string; home: string }
  | { page: 'tools'; home: string }

function parseRoute(): Route {
  const path = window.location.pathname
  const m = path.match(/^(.*)\/platform\/([\w-]+)\/?$/)
  if (m && findDetailBySlug(m[2])) {
    const home = m[1].endsWith('/') ? m[1] : `${m[1]}/`
    return { page: 'platform', slug: m[2], home }
  }
  const t = path.match(/^(.*)\/tools\/?$/)
  if (t) {
    const home = t[1].endsWith('/') ? t[1] : `${t[1]}/`
    return { page: 'tools', home }
  }
  return { page: 'home' }
}

function navigate(path: string) {
  window.history.pushState({}, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

/** 当前页面所在目录（如 /nav/），供站内链接作根 */
function homeBaseOf(): string {
  const p = window.location.pathname
  return p.endsWith('/') ? p : `${p}/`
}

export default function App() {
  const [query, setQuery] = useState('')
  const [activeRegion, setActiveRegion] = useState<string>('热门平台')
  const [route, setRoute] = useState<Route>(parseRoute)

  useEffect(() => {
    const onPop = () => setRoute(parseRoute())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // 全局搜索：跨区域匹配 name / desc
  const filteredRegions = useMemo(() => {
    if (!query.trim()) return REGIONS
    const q = query.trim().toLowerCase()
    return REGIONS.map((r) => ({
      ...r,
      sites: r.sites.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.desc || '').toLowerCase().includes(q),
      ),
    })).filter((r) => r.sites.length > 0)
  }, [query])

  // 详情页分支：/nav/platform/{slug}
  if (route.page === 'platform') {
    const detail = findDetailBySlug(route.slug)
    if (detail) {
      return (
        <PlatformDetailPage
          detail={detail}
          base={route.home}
          onBack={() => navigate(route.home)}
        />
      )
    }
  }

  // 工具专页分支：/nav/tools/
  if (route.page === 'tools') {
    return (
      <ToolsPage
        base={route.home}
        onBack={() => navigate(route.home)}
        onOpenTools={() => navigate(`${route.home}tools/`)}
      />
    )
  }

  return (
    <div className="app yd">
      <TopNav
        items={TOP_NAV}
        base={homeBaseOf()}
        onOpenTools={() => navigate(`${homeBaseOf()}tools/`)}
        onHome={() => navigate(homeBaseOf())}
      />

      <header className="yd-hero">
        <RouteArcs />
        <div className="yd-hero-inner">
          <h1 className="yd-title">YANDU <small>跨境导航</small></h1>
          <p className="yd-sub">收录 {ALL_SITES.length} 个跨境平台，按区域一键直达</p>
          <SearchBar
            value={query}
            onChange={setQuery}
            hotSearch={HOT_SEARCH}
          />
        </div>
      </header>

      <nav className="yd-tabs" aria-label="区域">
        <div className="yd-tabs-inner">
          {REGIONS.map((r) => (
            <button
              key={r.title}
              type="button"
              className={`yd-tab ${activeRegion === r.title ? 'is-active' : ''}`}
              aria-current={activeRegion === r.title ? 'true' : undefined}
              onClick={() => {
                setActiveRegion(r.title)
                setQuery('')
                // 滚动到对应区域
                const el = document.getElementById(`region-${r.title}`)
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
            >
              {r.title}
              <i className="yd-tab-count">{r.sites.length}</i>
            </button>
          ))}
        </div>
      </nav>

      <main className="yd-main">
        <PlatformGrid
          regions={filteredRegions}
          query={query}
          onOpenDetail={(slug) => {
            const home = window.location.pathname.endsWith('/')
              ? window.location.pathname
              : `${window.location.pathname}/`
            navigate(`${home}platform/${slug}`)
          }}
          onClearQuery={() => setQuery('')}
        />
      </main>

      <TopicList topics={TOPICS} />
      <SiteFooter footer={FOOTER} />
    </div>
  )
}
