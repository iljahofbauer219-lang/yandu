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
import { AiAppsPage } from './components/AiAppsPage'
import { AuthProvider } from './auth/AuthContext'
import { usePublicNav } from './api/usePublicNav'
import { AuthPage } from './pages/AuthPage'
import { SubmitPage } from './pages/SubmitPage'
import { ArticlesPage, ArticleDetailPage } from './pages/ArticlesPage'
import { VideoPage } from './pages/VideoPage'
import { PricingPage } from './pages/PricingPage'
import { AdminPage } from './pages/AdminPage'

type FeaturePage = 'login' | 'submit' | 'learn' | 'news' | 'mechanism' | 'video' | 'pricing' | 'admin'

// ===== 迷你路由：/nav/platform/{slug} → 详情页，/nav/tools/ → 工具页，/nav/<feature>/ → 平台功能页，其余 → 首页 =====
type Route =
  | { page: 'home' }
  | { page: 'platform'; slug: string; home: string }
  | { page: 'tools'; home: string }
  | { page: 'ai-apps'; home: string }
  | { page: 'article'; id: string; home: string }
  | { page: FeaturePage; home: string }

const FEATURE_PAGES: FeaturePage[] = ['login', 'submit', 'learn', 'news', 'mechanism', 'video', 'pricing', 'admin']

function withSlash(dir: string) {
  return dir.endsWith('/') ? dir : `${dir}/`
}

function parseRoute(): Route {
  const path = window.location.pathname
  const m = path.match(/^(.*)\/platform\/([\w-]+)\/?$/)
  if (m && findDetailBySlug(m[2])) {
    return { page: 'platform', slug: m[2], home: withSlash(m[1]) }
  }
  const t = path.match(/^(.*)\/tools\/?$/)
  if (t) {
    return { page: 'tools', home: withSlash(t[1]) }
  }
  const ai = path.match(/^(.*)\/ai-apps\/?$/)
  if (ai) {
    return { page: 'ai-apps', home: withSlash(ai[1]) }
  }
  const a = path.match(/^(.*)\/article\/([\w-]+)\/?$/)
  if (a) {
    return { page: 'article', id: a[2], home: withSlash(a[1]) }
  }
  const f = path.match(/^(.*)\/([\w-]+)\/?$/)
  if (f && FEATURE_PAGES.includes(f[2] as FeaturePage)) {
    return { page: f[2] as FeaturePage, home: withSlash(f[1]) }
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

function AppInner() {
  const [query, setQuery] = useState('')
  const [activeRegion, setActiveRegion] = useState<string>('热门平台')
  const [route, setRoute] = useState<Route>(parseRoute)
  const dbNav = usePublicNav()

  useEffect(() => {
    const onPop = () => setRoute(parseRoute())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const home = route.page === 'home' ? homeBaseOf() : route.home
  const onOpenTools = () => navigate(`${home}tools/`)
  const onHome = () => { navigate(home); window.scrollTo({ top: 0 }) }
  const onNavigate = (key: string) => {
    if (key === 'home') { onHome(); return }
    if (key === 'tools') { onOpenTools(); return }
    window.scrollTo({ top: 0 })
    navigate(`${home}${key}/`)
  }

  // 合并数据库已启用的平台分栏与已过审网址（按名称去重；接口不可达或仅种子数据时与纯静态完全一致）
  const mergedRegions = useMemo(() => {
    if (!dbNav.length) return REGIONS
    const list = REGIONS.map((r) => ({ title: r.title, sites: [...r.sites] }))
    for (const dc of dbNav.filter((c) => c.kind === 'PLATFORM')) {
      let target = list.find((r) => r.title === dc.name)
      if (!target) {
        target = { title: dc.name, sites: [] }
        list.push(target)
      }
      for (const s of dc.sites) {
        if (target.sites.some((x) => x.name === s.name)) continue
        target.sites.push({
          name: s.name,
          desc: s.desc || '',
          logo: s.logo || '',
          href: s.href && s.href.startsWith('http') ? s.href : s.url,
          guide: s.guide || '',
        })
      }
    }
    return list.filter((r) => r.sites.length > 0)
  }, [dbNav])

  // 全局搜索：跨区域匹配 name / desc
  const filteredRegions = useMemo(() => {
    if (!query.trim()) return mergedRegions
    const q = query.trim().toLowerCase()
    return mergedRegions.map((r) => ({
      ...r,
      sites: r.sites.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.desc || '').toLowerCase().includes(q),
      ),
    })).filter((r) => r.sites.length > 0)
  }, [query, mergedRegions])

  const shellProps = { base: home, onBack: onHome, onOpenTools, onNavigate }

  if (route.page === 'platform') {
    const detail = findDetailBySlug(route.slug)
    if (detail) {
      return (
        <PlatformDetailPage
          detail={detail}
          base={route.home}
          onBack={onHome}
        />
      )
    }
  }

  if (route.page === 'tools') {
    return <ToolsPage base={route.home} onBack={onHome} onOpenTools={onOpenTools} onNavigate={onNavigate} />
  }

  if (route.page === 'ai-apps') {
    return <AiAppsPage base={route.home} onBack={onHome} onOpenTools={onOpenTools} onNavigate={onNavigate} />
  }

  if (route.page === 'login') {
    return <AuthPage {...shellProps} onDone={onHome} />
  }

  if (route.page === 'submit') {
    return <SubmitPage {...shellProps} />
  }

  if (route.page === 'learn' || route.page === 'news' || route.page === 'mechanism') {
    const category = route.page === 'learn' ? 'LEARN' : route.page === 'news' ? 'NEWS' : 'MECHANISM'
    return <ArticlesPage {...shellProps} category={category} onOpenArticle={(id) => navigate(`${home}article/${id}`)} />
  }

  if (route.page === 'article') {
    return <ArticleDetailPage id={route.id} {...shellProps} />
  }

  if (route.page === 'video') {
    return <VideoPage {...shellProps} />
  }

  if (route.page === 'pricing') {
    return <PricingPage {...shellProps} />
  }

  if (route.page === 'admin') {
    return <AdminPage {...shellProps} />
  }

  return (
    <div className="app yd">
      <TopNav
        items={TOP_NAV}
        base={home}
        activeKey="home"
        onOpenTools={onOpenTools}
        onHome={onHome}
        onNavigate={onNavigate}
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
          {mergedRegions.map((r) => (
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
          onOpenDetail={(slug) => navigate(`${home}platform/${slug}`)}
          onClearQuery={() => setQuery('')}
        />
      </main>

      <TopicList topics={TOPICS} />
      <SiteFooter footer={FOOTER} />
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  )
}
