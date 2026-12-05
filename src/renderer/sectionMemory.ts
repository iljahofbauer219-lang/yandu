/**
 * 一级栏目界面记忆：切到别的栏目再回来时，回到本栏目上次所在界面
 * （货盘采集 → 大健云仓 → 采集候选，切去货盘仓库再切回来仍停在采集候选）。
 * 「栏目首页」= 回到该栏目的一级落地页，方便重新选操作。
 */

/** 一级栏目 → 该栏目归属的页面集合（栏目自身页 + 其子页面）。 */
export const SECTION_MEMBER_PAGES: Record<string, readonly string[]> = {
  'ie-browser': ['ie-browser'],
  'ai-collect': ['ai-collect', 'tasks', 'ozon', 'sourcing', 'comparison', 'eliminated', 'review', 'catalog', 'warehouse-dashboard', 'erp-collect'],
  'ai-search-collect': ['ai-search-collect', 'ebay-search-collect'],
  'ai-hub-warehouse': ['ai-hub-warehouse'],
  'ai-hub-my-pallet': ['ai-hub-my-pallet'],
  'ai-crossborder': ['ai-crossborder', 'ebay'],
  'ai-advisor': ['ai-advisor', 'online-advisor'],
  'ai-employee': ['ai-employee', 'ai-employee-workspace', 'ai-employee-listing', 'ai-employee-guardian'],
  'ai-art': ['ai-art', 'image-studio', 'realshift'],
  'ai-video': ['ai-video', 'ai-video-watch', 'ai-video-resource'],
  'ai-planet': ['ai-planet', 'compliance-knowledge', 'ops-knowledge', 'cb-news'],
  'ai-hq': ['ai-hq', 'system-admin', 'finance', 'ai-support', 'feishu', 'amazon-data-source', 'llm-keys', 'article-crawler', 'ai-tasks', 'ai-sample-library', 'dashboard']
}

/** 一级栏目首页：真正的一级落地页（重新选操作的地方）。 */
export const SECTION_HOME_PAGES: Record<string, string> = {
  'ie-browser': 'ie-browser',
  'ai-collect': 'ai-collect',
  'ai-search-collect': 'ai-search-collect',
  'ai-hub-warehouse': 'ai-hub-warehouse',
  'ai-hub-my-pallet': 'ai-hub-my-pallet',
  'ai-crossborder': 'ai-crossborder',
  'ai-advisor': 'online-advisor',
  'ai-employee': 'ai-employee',
  'ai-art': 'ai-art',
  'ai-video': 'ai-video',
  'ai-planet': 'ai-planet',
  'ai-hq': 'ai-hq'
}

const PAGE_SECTION: Record<string, string> = (() => {
  const map: Record<string, string> = {}
  for(const [section, pages] of Object.entries(SECTION_MEMBER_PAGES)) for(const page of pages) map[page] = section
  return map
})()

/** 页面归属的一级栏目；不属于任何栏目时返回 undefined。 */
export function sectionOfPage(page: string): string | undefined {
  return PAGE_SECTION[page]
}

export interface SectionPageMemory {
  /** 记录当前页归属栏目上次所在界面。 */
  record(page: string): void
  /** 某栏目上次所在界面；从未去过则 undefined。 */
  lastPageOf(section: string): string | undefined
}

export function createSectionPageMemory(): SectionPageMemory {
  const pages = new Map<string, string>()
  return {
    record: page => {
      const section = sectionOfPage(page)
      if (section) pages.set(section, page)
    },
    lastPageOf: section => pages.get(section)
  }
}

/**
 * 点侧边栏某一级栏目时该去哪：优先回到该栏目上次所在界面，
 * 越权或从未去过则回该栏目首页。
 */
export function resolveSectionTarget(section: string, memory: SectionPageMemory, isAllowed: (page: string) => boolean = () => true): string {
  const remembered = memory.lastPageOf(section)
  if (remembered && isAllowed(remembered)) return remembered
  return SECTION_HOME_PAGES[section] ?? section
}
