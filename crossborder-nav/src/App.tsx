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

// ===== 迷你路由：/nav/platform/{slug} → 详情页，其余 → 首页 =====
type Route =
  | { page: 'home' }
  | { page: 'platform'; slug: string; home: string }

function parseRoute(): Route {
  const path = window.location.pathname
  const m = path.match(/^(.*)\/platform\/([\w-]+)\/?$/)
  if (m && findDetailBySlug(m[2])) {
    const home = m[1].endsWith('/') ? m[1] : `${m[1]}/`
    return { page: 'platform', slug: m[2], home }
  }
  return { page: 'home' }
}

function navigate(path: string) {
  window.history.pushState({}, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

// ===== 头图航线背景（纯展示） =====
const HUB: [number, number] = [600, 250]
const ENDS: [number, number][] = [[110, 150], [230, 90], [360, 200], [860, 110], [1000, 190], [1110, 80], [760, 60]]

function RouteArcs() {
  const [hx, hy] = HUB
  return (
    <svg className="yd-arcs" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {ENDS.map(([x, y], i) => {
        const my = Math.min(hy, y) - 70 - (i % 3) * 18
        return (
          <g key={i}>
            <path
              className="yd-arc"
              d={`M${hx},${hy} Q${(hx + x) / 2},${my} ${x},${y}`}
              style={{ animationDelay: `${i * -0.4}s` }}
            />
            <circle className="yd-arc-dot" cx={x} cy={y} r={2.6} />
            <circle className="yd-arc-ring" cx={x} cy={y} r={5} style={{ animationDelay: `${i * 0.35}s` }} />
          </g>
        )
      })}
      <circle className="yd-arc-hub" cx={hx} cy={hy} r={4} />
      <circle className="yd-arc-ring" cx={hx} cy={hy} r={7} />
    </svg>
  )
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

  return (
    <div className="app yd">
      <TopNav items={TOP_NAV} />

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
