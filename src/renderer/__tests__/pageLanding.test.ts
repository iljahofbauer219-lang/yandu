import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  RENDERABLE_EXTRA_PAGES,
  isRestorableLastPage,
  resolveLandingFallback,
  resolveProfileLandingTarget,
  type LandingContext,
  type LandingNavItem
} from '../pageLanding'
import { SECTION_HOME_PAGES } from '../sectionMemory'
import { MENU_PERMISSION_TREE, hasMenuAccess } from '../../shared/menuPermissionTree'
import { resolveDevRuleKey } from '../../shared/devRules'

const appSource = readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')
const keepAliveSource = readFileSync(path.resolve(__dirname, '../pageKeepAlive.ts'), 'utf8')

const NAV_ITEMS: LandingNavItem[] = [
  { page: 'ie-browser', perm: 'menu.ie-browser' },
  { page: 'ai-collect', perm: 'menu.collect' },
  { page: 'ai-search-collect', perm: 'menu.search-collect' },
  { page: 'ai-hub-warehouse', perm: 'menu.warehouse.hub' },
  { page: 'ai-hub-my-pallet', perm: 'menu.warehouse.hub' },
  { page: 'ai-crossborder', perm: 'menu.crossborder' },
  { page: 'cb-news', perm: 'menu.cb-news', hidden: true },
  { page: 'ai-advisor', perm: 'menu.advisor' },
  { page: 'ai-employee', perm: 'menu.employee' },
  { page: 'ai-art', perm: 'menu.art', hidden: true },
  { page: 'ai-video', perm: 'menu.video', hidden: true },
  { page: 'ai-planet', perm: 'menu.planet' },
  { page: 'ai-hq', perm: 'menu.hq' }
]

interface CtxOverrides {
  perms?: string[]
  renderable?: string[]
  canViewDashboard?: boolean
}

function makeCtx(overrides: CtxOverrides = {}): LandingContext {
  const perms = overrides.perms ?? ['menu.ie-browser', 'menu.collect', 'menu.hq', 'dashboard.view']
  const permSet = new Set(perms)
  const hasPerm = (code: string) => permSet.has(code)
  const canMenu = (code: string) => {
    const node = MENU_PERMISSION_TREE.find(n => n.code === code)
    return node ? hasMenuAccess(hasPerm, node) : hasPerm(code)
  }
  const renderable = overrides.renderable
    ? new Set(overrides.renderable)
    : new Set(['ie-browser', 'ai-collect', 'online-advisor', 'finance', 'ai-tasks', 'dashboard', 'system-admin', 'ai-hq', 'ai-advisor'])
  const canViewDashboard = overrides.canViewDashboard ?? permSet.has('dashboard.view')
  return {
    navItems: NAV_ITEMS,
    canMenu,
    canViewDashboard,
    isPageRenderable: p => renderable.has(p),
    sectionHomePages: SECTION_HOME_PAGES
  }
}

describe('pageLanding 纯函数：恢复上次页与权限纠偏落点', () => {
  it('isRestorableLastPage 拒绝 null、当前页与非真实可渲染页，接受可渲染的其它页', () => {
    const ctx = makeCtx()
    expect(isRestorableLastPage(null, 'ie-browser', ctx)).toBe(false)
    expect(isRestorableLastPage('ie-browser', 'ie-browser', ctx)).toBe(false)
    expect(isRestorableLastPage('undefined', 'ie-browser', ctx)).toBe(false)
    expect(isRestorableLastPage('browser', 'ie-browser', ctx)).toBe(false)
    expect(isRestorableLastPage('ai-hq', 'ie-browser', ctx)).toBe(true)
    expect(isRestorableLastPage('dashboard', 'ie-browser', ctx)).toBe(true)
  })

  it('兜底落点取首个非 hidden 且 canMenu 通过的栏目首页（对齐 SECTION_HOME_PAGES）', () => {
    const ctx = makeCtx({ perms: ['menu.advisor', 'menu.collect'] })
    expect(resolveLandingFallback(ctx)).toBe('ai-collect')
    const advisorCtx = makeCtx({ perms: ['menu.advisor'], renderable: ['online-advisor', 'ai-advisor', 'system-admin'] })
    expect(resolveLandingFallback(advisorCtx)).toBe('online-advisor')
  })

  it('栏目首页不可渲染但栏目原页可渲染时回退栏目原页；两者都不可渲染则继续找下一可见栏目', () => {
    const advisorOnlyHomeBlocked = makeCtx({
      perms: ['menu.advisor'],
      renderable: ['ai-advisor', 'system-admin']
    })
    expect(resolveLandingFallback(advisorOnlyHomeBlocked)).toBe('ai-advisor')

    const ieUnreachable = makeCtx({
      perms: ['menu.ie-browser', 'menu.collect'],
      renderable: ['ai-collect', 'system-admin']
    })
    expect(resolveLandingFallback(ieUnreachable)).toBe('ai-collect')
  })

  it('hidden 导航项（cb-news/ai-art/ai-video）即使 canMenu 通过也绝不作为纠偏落点', () => {
    const ctx = makeCtx({
      perms: ['menu.cb-news', 'menu.art', 'menu.video'],
      renderable: ['cb-news', 'ai-art', 'ai-video', 'dashboard', 'system-admin'],
      canViewDashboard: true
    })
    expect(resolveLandingFallback(ctx)).toBe('dashboard')

    const noDash = makeCtx({
      perms: ['menu.cb-news', 'menu.art', 'menu.video'],
      renderable: ['cb-news', 'ai-art', 'ai-video', 'system-admin'],
      canViewDashboard: false
    })
    expect(resolveLandingFallback(noDash)).toBe('system-admin')
  })

  it('无任何可见栏目权限时：有 dashboard.view 落 dashboard，无 dashboard.view 落全员可达 system-admin，绝不落空白菜单页', () => {
    const withDash = makeCtx({ perms: [], renderable: ['dashboard', 'system-admin'], canViewDashboard: true })
    expect(resolveLandingFallback(withDash)).toBe('dashboard')

    const withoutDash = makeCtx({ perms: [], renderable: ['dashboard', 'system-admin'], canViewDashboard: false })
    expect(resolveLandingFallback(withoutDash)).toBe('system-admin')
  })

  it('首帧 ie-browser 可达时恢复可渲染的 saved（含 dashboard）；saved 不可渲染则留在 ie-browser 不乱跳', () => {
    const ctx = makeCtx()
    expect(resolveProfileLandingTarget('ie-browser', 'dashboard', ctx)).toBe('dashboard')
    expect(resolveProfileLandingTarget('ie-browser', 'finance', ctx)).toBe('finance')

    const noPermSaved = makeCtx({ renderable: ['ie-browser', 'system-admin'], canViewDashboard: false })
    expect(resolveProfileLandingTarget('ie-browser', 'dashboard', noPermSaved)).toBeNull()
    expect(resolveProfileLandingTarget('ie-browser', null, ctx)).toBeNull()
  })

  it('无 menu.ie-browser 权限用户首帧 ie-browser 不可达时仍优先恢复可渲染 saved，无 saved 再走兜底', () => {
    const ctx = makeCtx({ renderable: ['finance', 'ai-collect', 'system-admin'] })
    expect(resolveProfileLandingTarget('ie-browser', 'finance', ctx)).toBe('finance')

    const dirtySaved = makeCtx({ renderable: ['ai-collect', 'system-admin'] })
    expect(resolveProfileLandingTarget('ie-browser', 'undefined', dirtySaved)).toBe('ai-collect')
    expect(resolveProfileLandingTarget('ie-browser', null, dirtySaved)).toBe('ai-collect')
  })

  it('停留在可达业务页时即使 saved 不一致也原地不动（不劫持用户当前页）', () => {
    const ctx = makeCtx()
    expect(resolveProfileLandingTarget('ai-tasks', 'ai-tasks', ctx)).toBeNull()
    expect(resolveProfileLandingTarget('finance', 'ai-hq', ctx)).toBeNull()
    expect(resolveProfileLandingTarget('finance', 'dashboard', ctx)).toBeNull()
  })

  it('停留页权限被收回（不可渲染）时纠偏到兜底可见页，不写入不存在的 dashboard 空白陷阱', () => {
    const revokedFinance = makeCtx({
      perms: ['menu.ie-browser'],
      renderable: ['ie-browser', 'system-admin'],
      canViewDashboard: false
    })
    expect(resolveProfileLandingTarget('finance', 'finance', revokedFinance)).toBe('ie-browser')

    const noMenuWithDash = makeCtx({
      perms: [],
      renderable: ['dashboard', 'system-admin'],
      canViewDashboard: true
    })
    expect(resolveProfileLandingTarget('ai-tasks', 'ai-tasks', noMenuWithDash)).toBe('dashboard')
  })

  it('RENDERABLE_EXTRA_PAGES 只收非 aiModuleNav 的真实挂载业务页，排除子 tab 名与栏目导航页', () => {
    for (const page of [
      'ebay', 'ebay-search-collect', 'compliance-knowledge', 'ops-knowledge', 'system-admin',
      'warehouse-dashboard', 'tasks', 'ozon', 'sourcing', 'comparison', 'eliminated', 'review',
      'catalog', 'image-studio', 'realshift', 'publishing', 'procurement', 'finance', 'ai-support',
      'feishu', 'online-advisor', 'ai-video-watch', 'ai-video-resource', 'ai-tasks',
      'ai-employee-workspace', 'ai-employee-listing', 'ai-employee-guardian', 'amazon-data-source',
      'llm-keys', 'linduo-mall', 'bailian-mall', 'ai-sample-library', 'article-crawler', 'erp-collect'
    ]) {
      expect(RENDERABLE_EXTRA_PAGES.has(page), `缺少真实挂载页 ${page}`).toBe(true)
    }
    for (const bad of ['dashboard', 'ie-browser', 'ai-hq', 'ai-collect', 'ai-advisor', 'browser', 'library', 'local', 'optimize', 'premium', 'publish', 'undefined']) {
      expect(RENDERABLE_EXTRA_PAGES.has(bad), `不应收纳 ${bad}`).toBe(false)
    }
  })
})

describe('App.tsx 路由断点修复与守卫契约接线', () => {
  it('PAGE_PERM 登记 dashboard: dashboard.view，但 aiModuleNav 不加 dashboard、权限树码数不变', () => {
    const permBlock = appSource.slice(appSource.indexOf('const PAGE_PERM'), appSource.indexOf('const pageAllowed'))
    expect(permBlock).toContain("dashboard: 'dashboard.view'")

    const navBlock = appSource.slice(appSource.indexOf('const aiModuleNav'), appSource.indexOf('type ImageSourceProduct'))
    expect(navBlock).not.toContain("page: 'dashboard'")

    const level1 = MENU_PERMISSION_TREE.map(n => n.code)
    expect(level1).toHaveLength(12)
    expect(level1).not.toContain('dashboard.view')
    const allCodes = new Set<string>()
    for (const node of MENU_PERMISSION_TREE) {
      allCodes.add(node.code)
      for (const card of node.cards) allCodes.add(card.code)
    }
    expect(allCodes.size).toBe(156)
  })

  it('IIFE 首行即处理 dashboard 且独立校验 dashboard.view，if(!current) return null 原样保留，旧死代码分支已移除', () => {
    const head = "{(()=>{if(page==='dashboard')return hasPermission(profile,'dashboard.view')?<Dashboard/>:null;const current=aiModuleNav.find(item=>item.page===page);if(!current)return null;"
    expect(appSource).toContain(head)
    expect(appSource).not.toContain("if(page==='ie-browser')return null;if(page==='dashboard')return <Dashboard/>;")
    expect(appSource).toContain("if(page==='ai-hq')return")
  })

  it('[profile] effect 走 resolveProfileLandingTarget，保留 sessionStorage 读写与 [profile] 依赖及 pageReachable 原实现', () => {
    expect(appSource).toMatch(/import \{[^}]*createSectionPageMemory[^}]*\} from '\.\/sectionMemory'/)
    expect(appSource).toMatch(/import \{[^}]*SECTION_HOME_PAGES[^}]*\} from '\.\/sectionMemory'/)
    expect(appSource).toContain("from './pageLanding'")

    const start = appSource.indexOf('resolveProfileLandingTarget(page, saved')
    expect(start).toBeGreaterThan(-1)
    const effectStart = appSource.lastIndexOf('useEffect(() => {', start)
    const effectEnd = appSource.indexOf('}, [profile])', start)
    const effectBody = appSource.slice(effectStart, effectEnd)
    expect(effectBody).toContain('if (!profile) return')
    expect(effectBody).toContain('sessionStorage.getItem(LAST_PAGE_KEY)')
    expect(effectBody).not.toContain('aiModuleNav.find(item => canMenu(item.perm))')

    const pageReachableBody = appSource.slice(appSource.indexOf('const pageReachable'), appSource.indexOf('const [page, setPage]'))
    expect(pageReachableBody).toContain("p === 'system-admin'")
    expect(pageReachableBody).toContain('if (!pageAllowed(p)) return false')

    expect(appSource).toContain('sessionStorage.setItem(LAST_PAGE_KEY, page)')
    expect(keepAliveSource).not.toContain("'dashboard'")
    expect(resolveDevRuleKey({ page: 'dashboard' })).toBeNull()
  })

  it('受影响开发规则文档已原位同步新落点逻辑，不再把 dashboard 描述为空白陷阱', () => {
    const keys = [
      'ai-hq-home', 'ai-tasks', 'finance', 'compliance-knowledge', 'procurement',
      'ops-knowledge', 'ai-support', 'feishu', 'ie-browser', 'cb-news'
    ]
    for (const key of keys) {
      const doc = readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${key}.md`), 'utf8')
      expect(doc.match(/^## /gm)).toHaveLength(4)
      expect(doc).toContain('resolveProfileLandingTarget')
      expect(doc).not.toContain('已知空白陷阱')
      expect(doc).not.toContain('主内容区空白的已知陷阱')
      expect(doc).not.toContain('空白 `<main>` 陷阱')
      expect(doc).not.toContain('`dashboard` 空白陷阱')
    }
    const hqDoc = readFileSync(path.resolve(__dirname, '../../../docs/dev-rules/ai-hq-home.md'), 'utf8')
    expect(hqDoc).not.toContain('已知路由断点')
    expect(hqDoc).not.toContain('不可达死代码')
    expect(hqDoc).not.toContain('功能建设中')
  })
})
