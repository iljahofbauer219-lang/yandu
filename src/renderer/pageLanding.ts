export interface LandingNavItem {
  page: string
  perm: string
  hidden?: boolean
}

export interface LandingContext {
  navItems: readonly LandingNavItem[]
  canMenu: (perm: string) => boolean
  canViewDashboard: boolean
  isPageRenderable: (page: string) => boolean
  sectionHomePages: Readonly<Record<string, string>>
}

export const RENDERABLE_EXTRA_PAGES: ReadonlySet<string> = new Set([
  'ebay', 'ebay-search-collect', 'compliance-knowledge', 'ops-knowledge', 'system-admin',
  'warehouse-dashboard', 'tasks', 'ozon', 'sourcing', 'comparison', 'eliminated', 'review',
  'catalog', 'image-studio', 'realshift', 'publishing', 'procurement', 'finance', 'ai-support',
  'feishu', 'online-advisor', 'ai-video-watch', 'ai-video-resource', 'ai-tasks',
  'ai-employee-workspace', 'ai-employee-listing', 'ai-employee-guardian', 'amazon-data-source',
  'llm-keys', 'linduo-mall', 'bailian-mall', 'ai-sample-library', 'article-crawler', 'erp-collect'
])

export function isRestorableLastPage(saved: string | null, currentPage: string, ctx: LandingContext): saved is string {
  return saved !== null && saved !== currentPage && ctx.isPageRenderable(saved)
}

export function resolveLandingFallback(ctx: LandingContext): string {
  for (const item of ctx.navItems) {
    if (item.hidden || !ctx.canMenu(item.perm)) continue
    const home = ctx.sectionHomePages[item.page] ?? item.page
    if (ctx.isPageRenderable(home)) return home
    if (ctx.isPageRenderable(item.page)) return item.page
  }
  if (ctx.canViewDashboard && ctx.isPageRenderable('dashboard')) return 'dashboard'
  return 'system-admin'
}

// 返回值 null 表示维持当前页不动。仅首帧默认页 ie-browser 或当前页已不可渲染时允许恢复 saved / 走兜底，
// 避免 [profile] 常规刷新把用户从正在浏览的页面拽走；saved 与 currentPage 相同时也不会重复 setPage。
export function resolveProfileLandingTarget(currentPage: string, saved: string | null, ctx: LandingContext): string | null {
  const currentRenderable = ctx.isPageRenderable(currentPage)
  if ((currentPage === 'ie-browser' || !currentRenderable) && isRestorableLastPage(saved, currentPage, ctx)) {
    return saved
  }
  if (currentRenderable) return null
  return resolveLandingFallback(ctx)
}
