export const DEV_RULES_DIR = 'docs/dev-rules'

export interface DevRuleRegistryEntry {
  pageKey: string
  fileName: string
  relativePath: string
  label: string
}

export const DEV_RULE_REGISTRY: Record<string, DevRuleRegistryEntry> = {
  'app-global': {
    pageKey: 'app-global',
    fileName: 'app-global.md',
    relativePath: 'docs/dev-rules/app-global.md',
    label: 'APP 总开发规则'
  },
  'ebay-title': {
    pageKey: 'ebay-title',
    fileName: 'ebay-title.md',
    relativePath: 'docs/dev-rules/ebay-title.md',
    label: 'AI跨境（eBay平台）→ AI优化 → 标题优化'
  },
  'ebay-content': {
    pageKey: 'ebay-content',
    fileName: 'ebay-content.md',
    relativePath: 'docs/dev-rules/ebay-content.md',
    label: 'AI跨境（eBay平台）→ AI优化 → 描述优化'
  },
  'ebay-image': {
    pageKey: 'ebay-image',
    fileName: 'ebay-image.md',
    relativePath: 'docs/dev-rules/ebay-image.md',
    label: 'AI跨境（eBay平台）→ AI优化 → 图片优化'
  },
  'ebay-video': {
    pageKey: 'ebay-video',
    fileName: 'ebay-video.md',
    relativePath: 'docs/dev-rules/ebay-video.md',
    label: 'AI跨境（eBay平台）→ AI优化 → 视频生成'
  },
  'ebay-pricing': {
    pageKey: 'ebay-pricing',
    fileName: 'ebay-pricing.md',
    relativePath: 'docs/dev-rules/ebay-pricing.md',
    label: 'AI跨境（eBay平台）→ AI优化 → 售价设定'
  },
  'ebay-browser': {
    pageKey: 'ebay-browser',
    fileName: 'ebay-browser.md',
    relativePath: 'docs/dev-rules/ebay-browser.md',
    label: 'AI跨境（eBay平台）→ 店铺浏览'
  },
  'ebay-cloud-sync': {
    pageKey: 'ebay-cloud-sync',
    fileName: 'ebay-cloud-sync.md',
    relativePath: 'docs/dev-rules/ebay-cloud-sync.md',
    label: 'AI跨境（eBay平台）→ 跨机云同步总纲'
  },
  'ebay-local': {
    pageKey: 'ebay-local',
    fileName: 'ebay-local.md',
    relativePath: 'docs/dev-rules/ebay-local.md',
    label: 'AI跨境（eBay平台）→ 本地产品'
  },
  'ebay-premium': {
    pageKey: 'ebay-premium',
    fileName: 'ebay-premium.md',
    relativePath: 'docs/dev-rules/ebay-premium.md',
    label: 'AI跨境（eBay平台）→ 优品仓库'
  },
  'ebay-publish': {
    pageKey: 'ebay-publish',
    fileName: 'ebay-publish.md',
    relativePath: 'docs/dev-rules/ebay-publish.md',
    label: 'AI跨境（eBay平台）→ 线上发布'
  },
  'ebay-library': {
    pageKey: 'ebay-library',
    fileName: 'ebay-library.md',
    relativePath: 'docs/dev-rules/ebay-library.md',
    label: 'AI跨境（eBay平台）→ 线上产品'
  },
  'collect-home': {
    pageKey: 'collect-home',
    fileName: 'collect-home.md',
    relativePath: 'docs/dev-rules/collect-home.md',
    label: '货盘采集 → 栏目首页'
  },
  'collect-tasks': {
    pageKey: 'collect-tasks',
    fileName: 'collect-tasks.md',
    relativePath: 'docs/dev-rules/collect-tasks.md',
    label: '货盘采集 → AI采集'
  },
  'collect-candidates': {
    pageKey: 'collect-candidates',
    fileName: 'collect-candidates.md',
    relativePath: 'docs/dev-rules/collect-candidates.md',
    label: '货盘采集 → 采集候选'
  },
  'collect-selection': {
    pageKey: 'collect-selection',
    fileName: 'collect-selection.md',
    relativePath: 'docs/dev-rules/collect-selection.md',
    label: '货盘采集 → 优选产品'
  },
  'collect-comparison': {
    pageKey: 'collect-comparison',
    fileName: 'collect-comparison.md',
    relativePath: 'docs/dev-rules/collect-comparison.md',
    label: '货盘采集 → AI比价'
  },
  'collect-review': {
    pageKey: 'collect-review',
    fileName: 'collect-review.md',
    relativePath: 'docs/dev-rules/collect-review.md',
    label: '货盘采集 → 正式入库'
  },
  'collect-platform-gigacloud': {
    pageKey: 'collect-platform-gigacloud',
    fileName: 'collect-platform-gigacloud.md',
    relativePath: 'docs/dev-rules/collect-platform-gigacloud.md',
    label: '货盘采集 → 平台独立规则 → 大健云仓'
  },
  'collect-platform-saleyee': {
    pageKey: 'collect-platform-saleyee',
    fileName: 'collect-platform-saleyee.md',
    relativePath: 'docs/dev-rules/collect-platform-saleyee.md',
    label: '货盘采集 → 平台独立规则 → 赛盈'
  },
  'my-pallet-all': {
    pageKey: 'my-pallet-all',
    fileName: 'my-pallet-all.md',
    relativePath: 'docs/dev-rules/my-pallet-all.md',
    label: '我的货盘 → 全部产品'
  },
  'my-pallet-region': {
    pageKey: 'my-pallet-region',
    fileName: 'my-pallet-region.md',
    relativePath: 'docs/dev-rules/my-pallet-region.md',
    label: '我的货盘 → 地区货盘'
  },
  'my-pallet-arriving': {
    pageKey: 'my-pallet-arriving',
    fileName: 'my-pallet-arriving.md',
    relativePath: 'docs/dev-rules/my-pallet-arriving.md',
    label: '我的货盘 → 即将到货'
  },
  'my-pallet-delisted': {
    pageKey: 'my-pallet-delisted',
    fileName: 'my-pallet-delisted.md',
    relativePath: 'docs/dev-rules/my-pallet-delisted.md',
    label: '我的货盘 → 下架产品'
  },
  'online-advisor': {
    pageKey: 'online-advisor',
    fileName: 'online-advisor.md',
    relativePath: 'docs/dev-rules/online-advisor.md',
    label: 'AI参谋 → 在线参谋工作台'
  },
  'system-admin-members': {
    pageKey: 'system-admin-members',
    fileName: 'system-admin-members.md',
    relativePath: 'docs/dev-rules/system-admin-members.md',
    label: '系统管理 → 成员管理'
  },
  'system-admin-review': {
    pageKey: 'system-admin-review',
    fileName: 'system-admin-review.md',
    relativePath: 'docs/dev-rules/system-admin-review.md',
    label: '系统管理 → 注册审核'
  },
  'system-admin-crawler': {
    pageKey: 'system-admin-crawler',
    fileName: 'system-admin-crawler.md',
    relativePath: 'docs/dev-rules/system-admin-crawler.md',
    label: '系统管理 → 文章抓取'
  },
  'system-admin-org': {
    pageKey: 'system-admin-org',
    fileName: 'system-admin-org.md',
    relativePath: 'docs/dev-rules/system-admin-org.md',
    label: '系统管理 → 组织信息'
  },
  'collect-eliminated': {
    pageKey: 'collect-eliminated',
    fileName: 'collect-eliminated.md',
    relativePath: 'docs/dev-rules/collect-eliminated.md',
    label: '货盘采集 → 淘汰产品'
  },
  'warehouse-inbound': {
    pageKey: 'warehouse-inbound',
    fileName: 'warehouse-inbound.md',
    relativePath: 'docs/dev-rules/warehouse-inbound.md',
    label: '货盘仓库 → 入库处理'
  },
  'warehouse-all': {
    pageKey: 'warehouse-all',
    fileName: 'warehouse-all.md',
    relativePath: 'docs/dev-rules/warehouse-all.md',
    label: '货盘仓库 → 全部产品'
  },
  'warehouse-region': {
    pageKey: 'warehouse-region',
    fileName: 'warehouse-region.md',
    relativePath: 'docs/dev-rules/warehouse-region.md',
    label: '货盘仓库 → 地区货盘'
  },
  'warehouse-new': {
    pageKey: 'warehouse-new',
    fileName: 'warehouse-new.md',
    relativePath: 'docs/dev-rules/warehouse-new.md',
    label: '货盘仓库 → 新品速递'
  },
  'warehouse-hot': {
    pageKey: 'warehouse-hot',
    fileName: 'warehouse-hot.md',
    relativePath: 'docs/dev-rules/warehouse-hot.md',
    label: '货盘仓库 → 热销产品'
  },
  'warehouse-seasonal': {
    pageKey: 'warehouse-seasonal',
    fileName: 'warehouse-seasonal.md',
    relativePath: 'docs/dev-rules/warehouse-seasonal.md',
    label: '货盘仓库 → 时节热品'
  },
  'warehouse-promo': {
    pageKey: 'warehouse-promo',
    fileName: 'warehouse-promo.md',
    relativePath: 'docs/dev-rules/warehouse-promo.md',
    label: '货盘仓库 → 限时促销'
  },
  'warehouse-arriving': {
    pageKey: 'warehouse-arriving',
    fileName: 'warehouse-arriving.md',
    relativePath: 'docs/dev-rules/warehouse-arriving.md',
    label: '货盘仓库 → 即将到货'
  },
  'warehouse-delisted': {
    pageKey: 'warehouse-delisted',
    fileName: 'warehouse-delisted.md',
    relativePath: 'docs/dev-rules/warehouse-delisted.md',
    label: '货盘仓库 → 下架产品'
  },
  'employee-researcher': {
    pageKey: 'employee-researcher',
    fileName: 'employee-researcher.md',
    relativePath: 'docs/dev-rules/employee-researcher.md',
    label: 'AI员工 → 选品调研员'
  },
  'employee-listing': {
    pageKey: 'employee-listing',
    fileName: 'employee-listing.md',
    relativePath: 'docs/dev-rules/employee-listing.md',
    label: 'AI员工 → Listing精造师'
  },
  'employee-guardian': {
    pageKey: 'employee-guardian',
    fileName: 'employee-guardian.md',
    relativePath: 'docs/dev-rules/employee-guardian.md',
    label: 'AI员工 → 知识库守卫'
  },
  'art-image-studio': {
    pageKey: 'art-image-studio',
    fileName: 'art-image-studio.md',
    relativePath: 'docs/dev-rules/art-image-studio.md',
    label: 'AI美工 → AI生图'
  },
  'art-realshift': {
    pageKey: 'art-realshift',
    fileName: 'art-realshift.md',
    relativePath: 'docs/dev-rules/art-realshift.md',
    label: 'AI美工 → AI洗图'
  },
  'video-watch-skill': {
    pageKey: 'video-watch-skill',
    fileName: 'video-watch-skill.md',
    relativePath: 'docs/dev-rules/video-watch-skill.md',
    label: 'AI视频 → Watch Skill 视频解析'
  },
  'video-resource2skill': {
    pageKey: 'video-resource2skill',
    fileName: 'video-resource2skill.md',
    relativePath: 'docs/dev-rules/video-resource2skill.md',
    label: 'AI视频 → Resource2Skill Skill蒸馏'
  },
  'ie-browser': {
    pageKey: 'ie-browser',
    fileName: 'ie-browser.md',
    relativePath: 'docs/dev-rules/ie-browser.md',
    label: 'IE浏览 → 内嵌浏览器'
  },
  'crossborder-home': {
    pageKey: 'crossborder-home',
    fileName: 'crossborder-home.md',
    relativePath: 'docs/dev-rules/crossborder-home.md',
    label: 'AI跨境 → 栏目首页'
  },
  'crossborder-nav-portal': {
    pageKey: 'crossborder-nav-portal',
    fileName: 'crossborder-nav-portal.md',
    relativePath: 'docs/dev-rules/crossborder-nav-portal.md',
    label: '跨境导航站（独立门户）'
  },
  'employee-hub': {
    pageKey: 'employee-hub',
    fileName: 'employee-hub.md',
    relativePath: 'docs/dev-rules/employee-hub.md',
    label: 'AI员工 → 员工大全'
  },
  'search-collect-home': {
    pageKey: 'search-collect-home',
    fileName: 'search-collect-home.md',
    relativePath: 'docs/dev-rules/search-collect-home.md',
    label: '搜索采集 → 栏目首页'
  },
  'search-collect-ebay': {
    pageKey: 'search-collect-ebay',
    fileName: 'search-collect-ebay.md',
    relativePath: 'docs/dev-rules/search-collect-ebay.md',
    label: '搜索采集 → ebay搜索'
  },
  'ai-planet-home': {
    pageKey: 'ai-planet-home',
    fileName: 'ai-planet-home.md',
    relativePath: 'docs/dev-rules/ai-planet-home.md',
    label: 'AI星球 → 栏目首页'
  },
  'ai-hq-home': {
    pageKey: 'ai-hq-home',
    fileName: 'ai-hq-home.md',
    relativePath: 'docs/dev-rules/ai-hq-home.md',
    label: 'AI总部 → 栏目首页'
  },
  'hq-llm-keys': {
    pageKey: 'hq-llm-keys',
    fileName: 'hq-llm-keys.md',
    relativePath: 'docs/dev-rules/hq-llm-keys.md',
    label: 'AI总部 → 大模型API Key'
  },
  'hq-amazon-data-source': {
    pageKey: 'hq-amazon-data-source',
    fileName: 'hq-amazon-data-source.md',
    relativePath: 'docs/dev-rules/hq-amazon-data-source.md',
    label: 'AI总部 → Amazon 数据源'
  },
  'hq-linduo-mall': {
    pageKey: 'hq-linduo-mall',
    fileName: 'hq-linduo-mall.md',
    relativePath: 'docs/dev-rules/hq-linduo-mall.md',
    label: 'AI总部 → Linduo 模型广场'
  },
  'hq-bailian-mall': {
    pageKey: 'hq-bailian-mall',
    fileName: 'hq-bailian-mall.md',
    relativePath: 'docs/dev-rules/hq-bailian-mall.md',
    label: 'AI总部 → 百炼模型广场'
  },
  'advisor-sample-library': {
    pageKey: 'advisor-sample-library',
    fileName: 'advisor-sample-library.md',
    relativePath: 'docs/dev-rules/advisor-sample-library.md',
    label: 'AI总部 → 报告样例库'
  },
  'ops-knowledge': {
    pageKey: 'ops-knowledge',
    fileName: 'ops-knowledge.md',
    relativePath: 'docs/dev-rules/ops-knowledge.md',
    label: 'AI星球 → 知识库'
  },
  'compliance-knowledge': {
    pageKey: 'compliance-knowledge',
    fileName: 'compliance-knowledge.md',
    relativePath: 'docs/dev-rules/compliance-knowledge.md',
    label: 'AI总部 → 合规知识库'
  },
  'cb-news': {
    pageKey: 'cb-news',
    fileName: 'cb-news.md',
    relativePath: 'docs/dev-rules/cb-news.md',
    label: 'AI星球 → CB资讯'
  },
  'ai-tasks': {
    pageKey: 'ai-tasks',
    fileName: 'ai-tasks.md',
    relativePath: 'docs/dev-rules/ai-tasks.md',
    label: 'AI总部 → AI任务'
  },
  'finance': {
    pageKey: 'finance',
    fileName: 'finance.md',
    relativePath: 'docs/dev-rules/finance.md',
    label: 'AI总部 → AI财务'
  },
  'procurement': {
    pageKey: 'procurement',
    fileName: 'procurement.md',
    relativePath: 'docs/dev-rules/procurement.md',
    label: 'AI财务 → 采购与履约数据库'
  },
  'ai-support': {
    pageKey: 'ai-support',
    fileName: 'ai-support.md',
    relativePath: 'docs/dev-rules/ai-support.md',
    label: 'AI总部 → AI客服'
  },
  'feishu': {
    pageKey: 'feishu',
    fileName: 'feishu.md',
    relativePath: 'docs/dev-rules/feishu.md',
    label: 'AI总部 → AI飞书'
  },
  'article-crawler': {
    pageKey: 'article-crawler',
    fileName: 'article-crawler.md',
    relativePath: 'docs/dev-rules/article-crawler.md',
    label: 'AI总部 → 文章抓取'
  },
  'ai-video-home': {
    pageKey: 'ai-video-home',
    fileName: 'ai-video-home.md',
    relativePath: 'docs/dev-rules/ai-video-home.md',
    label: 'AI视频 → 栏目首页'
  },
  'catalog': {
    pageKey: 'catalog',
    fileName: 'catalog.md',
    relativePath: 'docs/dev-rules/catalog.md',
    label: '货盘采集 → 目录管理'
  },
  'publishing': {
    pageKey: 'publishing',
    fileName: 'publishing.md',
    relativePath: 'docs/dev-rules/publishing.md',
    label: 'AI发布工作台'
  }
}

export interface DevRuleLocation {
  page: string
  ebayTab?: string | null
  optimizeMode?: string | null
  subTab?: string | null
  supplyGroup?: string | null
  collectRuleScope?: 'public' | 'platform'
}

const EBAY_OPTIMIZE_RULE_MODES: Record<string, string> = {
  title: 'ebay-title',
  content: 'ebay-content',
  image: 'ebay-image',
  video: 'ebay-video',
  pricing: 'ebay-pricing'
}

const EBAY_TAB_RULE_PAGES: Record<string, string> = {
  browser: 'ebay-browser',
  local: 'ebay-local',
  premium: 'ebay-premium',
  publish: 'ebay-publish',
  library: 'ebay-library'
}

const COLLECT_PAGE_RULE_PAGES: Record<string, string> = {
  'ai-collect': 'collect-home',
  tasks: 'collect-tasks',
  ozon: 'collect-candidates',
  comparison: 'collect-selection',
  sourcing: 'collect-comparison',
  review: 'collect-review',
  eliminated: 'collect-eliminated'
}

const MY_PALLET_TAB_RULE_PAGES: Record<string, string> = {
  全部产品: 'my-pallet-all',
  地区货盘: 'my-pallet-region',
  即将到货: 'my-pallet-arriving',
  下架产品: 'my-pallet-delisted'
}

const WAREHOUSE_TAB_RULE_PAGES: Record<string, string> = {
  入库处理: 'warehouse-inbound',
  全部产品: 'warehouse-all',
  地区货盘: 'warehouse-region',
  新品速递: 'warehouse-new',
  热销产品: 'warehouse-hot',
  时节热品: 'warehouse-seasonal',
  限时促销: 'warehouse-promo',
  即将到货: 'warehouse-arriving',
  下架产品: 'warehouse-delisted'
}

const SYSTEM_ADMIN_TAB_RULE_PAGES: Record<string, string> = {
  members: 'system-admin-members',
  review: 'system-admin-review',
  crawler: 'system-admin-crawler',
  org: 'system-admin-org'
}

export const SYSTEM_ADMIN_RULE_OPTIONS: ReadonlyArray<{ pageKey: string; label: string }> = [
  { pageKey: 'system-admin-members', label: '成员管理' },
  { pageKey: 'system-admin-review', label: '注册审核' },
  { pageKey: 'system-admin-crawler', label: '文章抓取' },
  { pageKey: 'system-admin-org', label: '组织信息' }
]

export const EBAY_CLOUD_SYNC_RULE_KEY = 'ebay-cloud-sync'

export const EBAY_CLOUD_SYNC_PAGE_KEYS: ReadonlySet<string> = new Set([
  'ebay-local', 'ebay-title', 'ebay-content', 'ebay-image', 'ebay-video', 'ebay-pricing', 'ebay-premium', 'ebay-publish', 'ebay-library'
])

export const EBAY_CLOUD_SYNC_RULE_OPTIONS: ReadonlyArray<{ pageKey: string; label: string }> = [
  { pageKey: EBAY_CLOUD_SYNC_RULE_KEY, label: '跨机云同步总纲' }
]

const DIRECT_PAGE_RULE_PAGES: Record<string, string> = {
  'ai-employee-workspace': 'employee-researcher',
  'ai-employee-listing': 'employee-listing',
  'ai-employee-guardian': 'employee-guardian',
  'image-studio': 'art-image-studio',
  realshift: 'art-realshift',
  'ai-video-watch': 'video-watch-skill',
  'ai-video-resource': 'video-resource2skill',
  'ie-browser': 'ie-browser',
  'ai-crossborder': 'crossborder-home',
  'ai-employee': 'employee-hub',
  'ai-search-collect': 'search-collect-home',
  'ebay-search-collect': 'search-collect-ebay',
  'ai-planet': 'ai-planet-home',
  'ai-hq': 'ai-hq-home',
  'llm-keys': 'hq-llm-keys',
  'amazon-data-source': 'hq-amazon-data-source',
  'linduo-mall': 'hq-linduo-mall',
  'bailian-mall': 'hq-bailian-mall',
  'ai-sample-library': 'advisor-sample-library',
  'ops-knowledge': 'ops-knowledge',
  'compliance-knowledge': 'compliance-knowledge',
  'cb-news': 'cb-news',
  'ai-tasks': 'ai-tasks',
  finance: 'finance',
  procurement: 'procurement',
  'ai-support': 'ai-support',
  feishu: 'feishu',
  'article-crawler': 'article-crawler',
  'ai-video': 'ai-video-home',
  catalog: 'catalog',
  publishing: 'publishing'
}

const COLLECT_PLATFORM_KEYS_BY_SUPPLY_GROUP: Record<string, string> = {
  GIGACLOUD: 'collect-platform-gigacloud',
  SALEYEE_NA: 'collect-platform-saleyee',
  SALEYEE_EU: 'collect-platform-saleyee',
  SALEYEE_AS: 'collect-platform-saleyee',
  SALEYEE_OCE: 'collect-platform-saleyee',
  SALEYEE_LATAM: 'collect-platform-saleyee',
  SALEYEE_ME: 'collect-platform-saleyee'
}

export const COLLECT_PLATFORM_RULE_OPTIONS: ReadonlyArray<{ pageKey: string; label: string }> = [
  { pageKey: 'collect-platform-gigacloud', label: '大健云仓' },
  { pageKey: 'collect-platform-saleyee', label: '赛盈' }
]

export function resolveCollectPlatformRuleKey(supplyGroup?: string | null): string | null {
  if (typeof supplyGroup !== 'string' || !supplyGroup) return null
  return COLLECT_PLATFORM_KEYS_BY_SUPPLY_GROUP[supplyGroup] ?? null
}

export function isCollectPublicRuleKey(pageKey: string | null | undefined): boolean {
  if (!pageKey) return false
  return Object.values(COLLECT_PAGE_RULE_PAGES).includes(pageKey)
}

export function resolveDevRuleKey(location: DevRuleLocation): string | null {
  if (location.page === 'ebay') {
    if (location.subTab === 'cloud-sync') return EBAY_CLOUD_SYNC_RULE_KEY
    if (!location.ebayTab) return null
    if (location.ebayTab === 'optimize') {
      return location.optimizeMode ? EBAY_OPTIMIZE_RULE_MODES[location.optimizeMode] ?? null : null
    }
    return EBAY_TAB_RULE_PAGES[location.ebayTab] ?? null
  }
  if (COLLECT_PAGE_RULE_PAGES[location.page]) {
    if (location.collectRuleScope === 'platform') return resolveCollectPlatformRuleKey(location.supplyGroup) ?? COLLECT_PAGE_RULE_PAGES[location.page]
    return COLLECT_PAGE_RULE_PAGES[location.page]
  }
  if (location.page === 'ie-browser' && location.subTab === 'nav-portal') return 'crossborder-nav-portal'
  if (DIRECT_PAGE_RULE_PAGES[location.page]) return DIRECT_PAGE_RULE_PAGES[location.page]
  if (location.page === 'online-advisor') return 'online-advisor'
  if (location.page === 'ai-hub-my-pallet') {
    return location.subTab ? MY_PALLET_TAB_RULE_PAGES[location.subTab] ?? null : null
  }
  if (location.page === 'ai-hub-warehouse') {
    return location.subTab ? WAREHOUSE_TAB_RULE_PAGES[location.subTab] ?? null : null
  }
  if (location.page === 'system-admin') {
    return location.subTab ? SYSTEM_ADMIN_TAB_RULE_PAGES[location.subTab] ?? null : null
  }
  return null
}

export function devRuleFileName(pageKey: unknown): string {
  if (typeof pageKey !== 'string' || !pageKey) throw new Error('无效的开发规则页面标识')
  const entry = DEV_RULE_REGISTRY[pageKey]
  if (!entry || !/^[a-z0-9][a-z0-9-]*\.md$/.test(entry.fileName)) {
    throw new Error('本页暂未配置开发规则')
  }
  return entry.fileName
}

export interface DevRuleDocument {
  pageKey: string
  fileName: string
  relativePath: string
  content: string
  exists: boolean
  updatedAt: string | null
}

export interface DevRuleSectionSaveResult extends DevRuleDocument {
  ok: boolean
  sectionIndex: number
}

export interface DevRuleAppendResult extends DevRuleDocument {
  ok: boolean
  heading: string
  sectionIndex: number
}

export interface DevRuleOptimizeResult {
  ok: boolean
  content: string
}

export function devRuleErrorMessage(reason: unknown): string {
  const raw = reason instanceof Error ? reason.message : String(reason ?? '')
  const stripped = raw.replace(/^Error invoking remote method '[^']+':\s*(?:Error:\s*)?/, '').trim()
  return stripped || '操作失败，请稍后重试'
}
