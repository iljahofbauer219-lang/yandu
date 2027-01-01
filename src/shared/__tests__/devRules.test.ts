import { describe, expect, it } from 'vitest'
import { COLLECT_PLATFORM_RULE_OPTIONS, DEV_RULE_REGISTRY, EBAY_CLOUD_SYNC_PAGE_KEYS, EBAY_CLOUD_SYNC_RULE_KEY, EBAY_CLOUD_SYNC_RULE_OPTIONS, devRuleFileName, isCollectPublicRuleKey, resolveCollectPlatformRuleKey, resolveDevRuleKey } from '../devRules'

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
    expect(Object.keys(DEV_RULE_REGISTRY).sort()).toEqual(["advisor-sample-library", "ai-hq-home", "ai-planet-home", "ai-support", "ai-tasks", "ai-video-home", "app-global", "art-image-studio", "art-realshift", "article-crawler", "catalog", "cb-news", "collect-candidates", "collect-comparison", "collect-eliminated", "collect-home", "collect-platform-gigacloud", "collect-platform-saleyee", "collect-review", "collect-selection", "collect-tasks", "compliance-knowledge", "crossborder-home", "crossborder-nav-portal", "ebay-browser", "ebay-cloud-sync", "ebay-content", "ebay-image", "ebay-library", "ebay-local", "ebay-premium", "ebay-pricing", "ebay-publish", "ebay-title", "ebay-video", "employee-guardian", "employee-hub", "employee-listing", "employee-researcher", "feishu", "finance", "hq-amazon-data-source", "hq-bailian-mall", "hq-linduo-mall", "hq-llm-keys", "ie-browser", "my-pallet-all", "my-pallet-arriving", "my-pallet-delisted", "my-pallet-region", "online-advisor", "ops-knowledge", "procurement", "publishing", "search-collect-ebay", "search-collect-home", "system-admin-crawler", "system-admin-members", "system-admin-org", "system-admin-review", "video-resource2skill", "video-watch-skill", "warehouse-all", "warehouse-arriving", "warehouse-delisted", "warehouse-hot", "warehouse-inbound", "warehouse-new", "warehouse-promo", "warehouse-region", "warehouse-seasonal"])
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

  it('货盘采集平台独立规则注册与归一：GIGACLOUD/赛盈各地区码归一，公共映射与公共规则 key 判定不变', () => {
    expect(DEV_RULE_REGISTRY['collect-platform-gigacloud']).toMatchObject({
      pageKey: 'collect-platform-gigacloud',
      fileName: 'collect-platform-gigacloud.md',
      relativePath: 'docs/dev-rules/collect-platform-gigacloud.md',
      label: '货盘采集 → 平台独立规则 → 大健云仓'
    })
    expect(DEV_RULE_REGISTRY['collect-platform-saleyee']).toMatchObject({
      pageKey: 'collect-platform-saleyee',
      fileName: 'collect-platform-saleyee.md',
      relativePath: 'docs/dev-rules/collect-platform-saleyee.md',
      label: '货盘采集 → 平台独立规则 → 赛盈'
    })
    expect(devRuleFileName('collect-platform-gigacloud')).toBe('collect-platform-gigacloud.md')
    expect(devRuleFileName('collect-platform-saleyee')).toBe('collect-platform-saleyee.md')

    expect(COLLECT_PLATFORM_RULE_OPTIONS).toEqual([
      { pageKey: 'collect-platform-gigacloud', label: '大健云仓' },
      { pageKey: 'collect-platform-saleyee', label: '赛盈' }
    ])

    expect(resolveCollectPlatformRuleKey('GIGACLOUD')).toBe('collect-platform-gigacloud')
    for (const code of ['SALEYEE_NA', 'SALEYEE_EU', 'SALEYEE_AS', 'SALEYEE_OCE', 'SALEYEE_LATAM', 'SALEYEE_ME']) {
      expect(resolveCollectPlatformRuleKey(code)).toBe('collect-platform-saleyee')
    }
    for (const unmatched of [undefined, null, '', '1688', 'OZON', 'KJDS', 'SALEYEE', 'SALEYEE_UNKNOWN']) {
      expect(resolveCollectPlatformRuleKey(unmatched)).toBeNull()
    }

    expect(resolveDevRuleKey({ page: 'tasks', collectRuleScope: 'platform', supplyGroup: 'SALEYEE_EU' })).toBe('collect-platform-saleyee')
    expect(resolveDevRuleKey({ page: 'ai-collect', collectRuleScope: 'platform', supplyGroup: 'GIGACLOUD' })).toBe('collect-platform-gigacloud')
    expect(resolveDevRuleKey({ page: 'review', collectRuleScope: 'platform', supplyGroup: '1688' })).toBe('collect-review')
    expect(resolveDevRuleKey({ page: 'tasks', supplyGroup: 'SALEYEE_NA' })).toBe('collect-tasks')
    expect(resolveDevRuleKey({ page: 'ebay', ebayTab: 'local', collectRuleScope: 'platform', supplyGroup: 'GIGACLOUD' })).toBe('ebay-local')

    expect(isCollectPublicRuleKey('collect-home')).toBe(true)
    expect(isCollectPublicRuleKey('collect-eliminated')).toBe(true)
    expect(isCollectPublicRuleKey('collect-platform-gigacloud')).toBe(false)
    expect(isCollectPublicRuleKey(null)).toBe(false)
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

  it('跨机云同步总纲 ebay-cloud-sync 注册并经 ebay + subTab=cloud-sync 精确映射，不抢占 9 个业务页默认规则', () => {
    expect(EBAY_CLOUD_SYNC_RULE_KEY).toBe('ebay-cloud-sync')
    expect(DEV_RULE_REGISTRY['ebay-cloud-sync']).toMatchObject({
      pageKey: 'ebay-cloud-sync',
      fileName: 'ebay-cloud-sync.md',
      relativePath: 'docs/dev-rules/ebay-cloud-sync.md',
      label: 'AI跨境（eBay平台）→ 跨机云同步总纲'
    })
    expect(devRuleFileName('ebay-cloud-sync')).toBe('ebay-cloud-sync.md')
    expect(resolveDevRuleKey({ page: 'ebay', subTab: 'cloud-sync' })).toBe('ebay-cloud-sync')
    expect(resolveDevRuleKey({ page: 'ebay', subTab: 'cloud-sync', ebayTab: 'optimize', optimizeMode: 'title' })).toBe('ebay-cloud-sync')
    expect(EBAY_CLOUD_SYNC_PAGE_KEYS.size).toBe(9)
    for (const key of EBAY_CLOUD_SYNC_PAGE_KEYS) {
      const mode = key.replace('ebay-', '')
      if (['title', 'content', 'image', 'video', 'pricing'].includes(mode)) {
        expect(resolveDevRuleKey({ page: 'ebay', ebayTab: 'optimize', optimizeMode: mode, subTab: 'home' })).toBe(key)
      } else {
        expect(resolveDevRuleKey({ page: 'ebay', ebayTab: mode, subTab: 'home' })).toBe(key)
      }
    }
    expect(EBAY_CLOUD_SYNC_RULE_OPTIONS).toEqual([{ pageKey: 'ebay-cloud-sync', label: '跨机云同步总纲' }])
    expect(resolveDevRuleKey({ page: 'dashboard', subTab: 'cloud-sync' })).toBeNull()
    expect(resolveDevRuleKey({ page: 'online-advisor', subTab: 'cloud-sync' })).toBe('online-advisor')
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
