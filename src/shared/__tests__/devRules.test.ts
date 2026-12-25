import { describe, expect, it } from 'vitest'
import { DEV_RULE_REGISTRY, devRuleFileName, resolveDevRuleKey } from '../devRules'

describe('devRules 页面映射与文件名白名单', () => {
  it('eBay AI优化下 5 个 optimizeMode 各自映射到对应规则页，非 optimize 或未识别模式返回 null', () => {
    const modes = ['title', 'content', 'image', 'video', 'pricing'] as const
    for (const mode of modes) {
      expect(resolveDevRuleKey({ page: 'ebay', ebayTab: 'optimize', optimizeMode: mode })).toBe(`ebay-${mode}`)
    }
    for (const unknown of [null, undefined, '', 'keywords', 'seo']) {
      expect(resolveDevRuleKey({ page: 'ebay', ebayTab: 'optimize', optimizeMode: unknown })).toBeNull()
    }
    for (const tab of [null, undefined, '', 'unknown-tab']) {
      expect(resolveDevRuleKey({ page: 'ebay', ebayTab: tab, optimizeMode: 'title' })).toBeNull()
      expect(resolveDevRuleKey({ page: 'ebay', ebayTab: tab, optimizeMode: 'pricing' })).toBeNull()
    }
    expect(resolveDevRuleKey({ page: 'dashboard', ebayTab: 'optimize', optimizeMode: 'title' })).toBeNull()
    expect(resolveDevRuleKey({ page: 'dashboard', ebayTab: 'optimize', optimizeMode: 'image' })).toBeNull()
    expect(resolveDevRuleKey({ page: 'ebay-search-collect', ebayTab: 'optimize', optimizeMode: 'title' })).toBe('search-collect-ebay')
    expect(resolveDevRuleKey({ page: 'ebay-search-collect', ebayTab: 'optimize', optimizeMode: 'video' })).toBe('search-collect-ebay')
  })

  it('eBay 5 个一级页签（店铺浏览/本地产品/优品仓库/线上发布/线上产品）映射到对应规则且不受残留 optimizeMode 影响', () => {
    for (const tab of ['browser', 'local', 'premium', 'publish', 'library'] as const) {
      for (const mode of [undefined, null, '', 'title', 'content', 'image', 'video', 'pricing']) {
        expect(resolveDevRuleKey({ page: 'ebay', ebayTab: tab, optimizeMode: mode })).toBe(`ebay-${tab}`)
      }
      expect(resolveDevRuleKey({ page: 'dashboard', ebayTab: tab, optimizeMode: 'title' })).toBeNull()
      expect(resolveDevRuleKey({ page: 'ebay-search-collect', ebayTab: tab })).toBe('search-collect-ebay')
    }
  })

  it('已注册 pageKey 对应固定 .md 文件名，未注册或路径穿越一律拒绝', () => {
    expect(devRuleFileName('ebay-title')).toBe('ebay-title.md')
    expect(DEV_RULE_REGISTRY['ebay-title'].relativePath).toBe('docs/dev-rules/ebay-title.md')
    expect(Object.keys(DEV_RULE_REGISTRY).sort()).toEqual(["advisor-sample-library", "ai-hq-home", "ai-planet-home", "ai-support", "ai-tasks", "ai-video-home", "art-image-studio", "art-realshift", "article-crawler", "catalog", "cb-news", "collect-candidates", "collect-comparison", "collect-eliminated", "collect-home", "collect-review", "collect-selection", "collect-tasks", "compliance-knowledge", "crossborder-home", "crossborder-nav-portal", "ebay-browser", "ebay-content", "ebay-image", "ebay-library", "ebay-local", "ebay-premium", "ebay-pricing", "ebay-publish", "ebay-title", "ebay-video", "employee-guardian", "employee-hub", "employee-listing", "employee-researcher", "feishu", "finance", "hq-amazon-data-source", "hq-bailian-mall", "hq-linduo-mall", "hq-llm-keys", "ie-browser", "my-pallet-all", "my-pallet-arriving", "my-pallet-delisted", "my-pallet-region", "online-advisor", "ops-knowledge", "procurement", "publishing", "search-collect-ebay", "search-collect-home", "system-admin-crawler", "system-admin-members", "system-admin-org", "system-admin-review", "video-resource2skill", "video-watch-skill", "warehouse-all", "warehouse-arriving", "warehouse-delisted", "warehouse-hot", "warehouse-inbound", "warehouse-new", "warehouse-promo", "warehouse-region", "warehouse-seasonal"])
    for (const key of Object.keys(DEV_RULE_REGISTRY)) {
      expect(devRuleFileName(key)).toBe(`${key}.md`)
      expect(DEV_RULE_REGISTRY[key].relativePath).toBe(`docs/dev-rules/${key}.md`)
    }
    expect(() => devRuleFileName('unknown-page')).toThrow()
    expect(() => devRuleFileName('../../etc/passwd')).toThrow()
    expect(() => devRuleFileName('..')).toThrow()
    expect(() => devRuleFileName('')).toThrow()
    expect(() => devRuleFileName(123)).toThrow()
  })

  it('货盘采集 7 个流程页（含淘汰产品顶层 page）各自映射到对应规则，未配置的关联页返回 null', () => {
    const cases: Array<[string, string]> = [
      ['ai-collect', 'collect-home'],
      ['tasks', 'collect-tasks'],
      ['ozon', 'collect-candidates'],
      ['comparison', 'collect-selection'],
      ['sourcing', 'collect-comparison'],
      ['review', 'collect-review'],
      ['eliminated', 'collect-eliminated']
    ]
    for (const [page, key] of cases) {
      expect(resolveDevRuleKey({ page })).toBe(key)
      expect(resolveDevRuleKey({ page, subTab: 'all' })).toBe(key)
    }
    for (const page of ['warehouse-dashboard', 'erp-collect', 'ozon-search', 'supply-search']) {
      expect(resolveDevRuleKey({ page })).toBeNull()
    }
  })

  it('货盘仓库（ai-hub-warehouse）按 hubTab（subTab）映射 9 篇规则，空值/未知 tab 返回 null 且与我的货盘隔离', () => {
    const cases: Array<[string, string]> = [
      ['入库处理', 'warehouse-inbound'],
      ['全部产品', 'warehouse-all'],
      ['地区货盘', 'warehouse-region'],
      ['新品速递', 'warehouse-new'],
      ['热销产品', 'warehouse-hot'],
      ['时节热品', 'warehouse-seasonal'],
      ['限时促销', 'warehouse-promo'],
      ['即将到货', 'warehouse-arriving'],
      ['下架产品', 'warehouse-delisted']
    ]
    for (const [subTab, key] of cases) {
      expect(resolveDevRuleKey({ page: 'ai-hub-warehouse', subTab })).toBe(key)
      expect(resolveDevRuleKey({ page: 'ai-hub-warehouse', subTab, ebayTab: 'local', optimizeMode: 'title' })).toBe(key)
    }
    for (const subTab of [undefined, null, '', '未知栏目', 'all']) {
      expect(resolveDevRuleKey({ page: 'ai-hub-warehouse', subTab })).toBeNull()
    }
    expect(resolveDevRuleKey({ page: 'ai-hub-warehouse' })).toBeNull()
    expect(resolveDevRuleKey({ page: 'eliminated', ebayTab: 'optimize', optimizeMode: 'title' })).toBe('collect-eliminated')
  })

  it('我的货盘按 hubTab（subTab）映射 4 篇规则，空值/未知 tab 返回 null', () => {
    const cases: Array<[string, string]> = [
      ['全部产品', 'my-pallet-all'],
      ['地区货盘', 'my-pallet-region'],
      ['即将到货', 'my-pallet-arriving'],
      ['下架产品', 'my-pallet-delisted']
    ]
    for (const [subTab, key] of cases) {
      expect(resolveDevRuleKey({ page: 'ai-hub-my-pallet', subTab })).toBe(key)
    }
    for (const subTab of [undefined, null, '', '入库处理', '新品速递', '未知栏目']) {
      expect(resolveDevRuleKey({ page: 'ai-hub-my-pallet', subTab })).toBeNull()
    }
  })

  it('AI参谋落在 online-advisor（无需 subTab），侧栏栏目占位键 ai-advisor 返回 null', () => {
    expect(resolveDevRuleKey({ page: 'online-advisor' })).toBe('online-advisor')
    expect(resolveDevRuleKey({ page: 'online-advisor', subTab: null })).toBe('online-advisor')
    expect(resolveDevRuleKey({ page: 'ai-advisor' })).toBeNull()
  })

  it('系统管理按 AdminTab（subTab）映射 4 篇规则，个人自助/空值/未知 tab 返回 null', () => {
    const cases: Array<[string, string]> = [
      ['members', 'system-admin-members'],
      ['review', 'system-admin-review'],
      ['crawler', 'system-admin-crawler'],
      ['org', 'system-admin-org']
    ]
    for (const [subTab, key] of cases) {
      expect(resolveDevRuleKey({ page: 'system-admin', subTab })).toBe(key)
    }
    for (const subTab of [undefined, null, '', 'personal', 'roles']) {
      expect(resolveDevRuleKey({ page: 'system-admin', subTab })).toBeNull()
    }
    expect(resolveDevRuleKey({ page: 'system-admin' })).toBeNull()
  })

  it('AI员工 3 岗位与 AI美工/AI视频 4 页纯按 page 映射 7 篇规则，不受内部子页签或 ebayTab/subTab 污染', () => {
    const cases: Array<[string, string]> = [
      ['ai-employee-workspace', 'employee-researcher'],
      ['ai-employee-listing', 'employee-listing'],
      ['ai-employee-guardian', 'employee-guardian'],
      ['image-studio', 'art-image-studio'],
      ['realshift', 'art-realshift'],
      ['ai-video-watch', 'video-watch-skill'],
      ['ai-video-resource', 'video-resource2skill']
    ]
    for (const [page, key] of cases) {
      expect(resolveDevRuleKey({ page })).toBe(key)
      for (const subTab of [undefined, null, '', 'home', 'process', 'workbench', 'archive', 'browser']) {
        expect(resolveDevRuleKey({ page, subTab, ebayTab: 'optimize', optimizeMode: 'title' })).toBe(key)
      }
    }
    for (const page of ['ai-art']) {
      expect(resolveDevRuleKey({ page })).toBeNull()
    }
  })

  it('栏目首页/IE浏览/搜索采集/AI总部子页等 12 页纯按 page 映射 12 篇规则，不受 subTab/ebayTab 污染', () => {
    const cases: Array<[string, string]> = [
      ['ie-browser', 'ie-browser'],
      ['ai-crossborder', 'crossborder-home'],
      ['ai-employee', 'employee-hub'],
      ['ai-search-collect', 'search-collect-home'],
      ['ebay-search-collect', 'search-collect-ebay'],
      ['ai-planet', 'ai-planet-home'],
      ['ai-hq', 'ai-hq-home'],
      ['llm-keys', 'hq-llm-keys'],
      ['amazon-data-source', 'hq-amazon-data-source'],
      ['linduo-mall', 'hq-linduo-mall'],
      ['bailian-mall', 'hq-bailian-mall'],
      ['ai-sample-library', 'advisor-sample-library']
    ]
    for (const [page, key] of cases) {
      expect(resolveDevRuleKey({ page })).toBe(key)
      for (const subTab of [undefined, null, '', '全部产品', 'home', 'crawler', 'members', 'browser', '地区货盘']) {
        expect(resolveDevRuleKey({ page, subTab, ebayTab: 'optimize', optimizeMode: 'title' })).toBe(key)
      }
      expect(devRuleFileName(key)).toBe(`${key}.md`)
    }
    for (const page of ['erp-collect', 'warehouse-dashboard', 'ai-advisor', 'ai-art', 'dashboard']) {
      expect(resolveDevRuleKey({ page })).toBeNull()
    }
  })

  it('知识库/合规/CB资讯/AI任务/财务/采购/客服/飞书/文章抓取/AI视频首页/目录/发布 12 个真实可达 page 纯按 page 映射', () => {
    const cases: Array<[string, string]> = [
      ['ops-knowledge', 'ops-knowledge'],
      ['compliance-knowledge', 'compliance-knowledge'],
      ['cb-news', 'cb-news'],
      ['ai-tasks', 'ai-tasks'],
      ['finance', 'finance'],
      ['procurement', 'procurement'],
      ['ai-support', 'ai-support'],
      ['feishu', 'feishu'],
      ['article-crawler', 'article-crawler'],
      ['ai-video', 'ai-video-home'],
      ['catalog', 'catalog'],
      ['publishing', 'publishing']
    ]
    for (const [page, key] of cases) {
      expect(resolveDevRuleKey({ page })).toBe(key)
      for (const subTab of [undefined, null, '', 'home', 'members', '全部产品']) {
        expect(resolveDevRuleKey({ page, subTab, ebayTab: 'optimize', optimizeMode: 'title' })).toBe(key)
      }
      expect(devRuleFileName(key)).toBe(`${key}.md`)
      expect(DEV_RULE_REGISTRY[key].fileName).toBe(`${key}.md`)
      expect(DEV_RULE_REGISTRY[key].relativePath).toBe(`docs/dev-rules/${key}.md`)
    }
  })

  it('非 eBay 页面不污染 ebay 映射：非 ebay 页即便传 ebayTab/optimizeMode 也只看非 ebay 规则', () => {
    expect(resolveDevRuleKey({ page: 'online-advisor', ebayTab: 'optimize', optimizeMode: 'title' })).toBe('online-advisor')
    expect(resolveDevRuleKey({ page: 'ai-hub-my-pallet', subTab: '全部产品', ebayTab: 'local' })).toBe('my-pallet-all')
    expect(resolveDevRuleKey({ page: 'dashboard', ebayTab: 'local', optimizeMode: 'title' })).toBeNull()
  })

  it('独立跨境导航站规则 crossborder-nav-portal 经 ie-browser + subTab=nav-portal 精确映射且不抢占既有页面规则', () => {
    expect(DEV_RULE_REGISTRY['crossborder-nav-portal']).toBeDefined()
    expect(DEV_RULE_REGISTRY['crossborder-nav-portal'].label).toBe('跨境导航站（独立门户）')
    expect(DEV_RULE_REGISTRY['crossborder-nav-portal'].fileName).toBe('crossborder-nav-portal.md')
    expect(DEV_RULE_REGISTRY['crossborder-nav-portal'].relativePath).toBe('docs/dev-rules/crossborder-nav-portal.md')
    expect(devRuleFileName('crossborder-nav-portal')).toBe('crossborder-nav-portal.md')
    expect(resolveDevRuleKey({ page: 'ie-browser', subTab: 'nav-portal' })).toBe('crossborder-nav-portal')
    expect(resolveDevRuleKey({ page: 'ie-browser', subTab: 'nav-portal', ebayTab: 'optimize', optimizeMode: 'title' })).toBe('crossborder-nav-portal')
    for (const subTab of [undefined, null, '', 'browser', 'home', '其它']) {
      expect(resolveDevRuleKey({ page: 'ie-browser', subTab })).toBe('ie-browser')
      expect(resolveDevRuleKey({ page: 'ie-browser', subTab, ebayTab: 'optimize', optimizeMode: 'title' })).toBe('ie-browser')
    }
    expect(resolveDevRuleKey({ page: 'ai-hq' })).toBe('ai-hq-home')
    expect(resolveDevRuleKey({ page: 'ai-hq', subTab: 'nav-portal' })).toBe('ai-hq-home')
    expect(resolveDevRuleKey({ page: 'crossborder-nav', subTab: 'nav-portal' })).toBeNull()
  })
})
