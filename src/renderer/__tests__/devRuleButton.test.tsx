import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import DevRuleModal, { type DevRuleModalProps } from '../DevRuleModal'
import { DEV_RULE_REGISTRY, EBAY_CLOUD_SYNC_PAGE_KEYS, EBAY_CLOUD_SYNC_RULE_KEY, EBAY_CLOUD_SYNC_RULE_OPTIONS, resolveDevRuleKey } from '../../shared/devRules'

const appSource = readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')
const preloadSource = readFileSync(path.resolve(__dirname, '../../preload/preload.ts'), 'utf8')
const mainSource = readFileSync(path.resolve(__dirname, '../../main/main.ts'), 'utf8')
const globalSource = readFileSync(path.resolve(__dirname, '../global.d.ts'), 'utf8')
const agentsPath = path.resolve(__dirname, '../../../AGENTS.md')
const ruleDocPath = path.resolve(__dirname, '../../../docs/dev-rules/ebay-title.md')

const settingsIndex = appSource.indexOf('title="设置"')
const ruleButtonIndex = appSource.indexOf('开发规则</button>')
const quitIndex = appSource.indexOf('title="退出登录"')

const baseProps: DevRuleModalProps = {
  open: true,
  pageKey: 'ebay-title',
  pageLabel: 'AI优化 → 标题优化',
  markdown: '# 文件头\n\n> 说明\n\n## 1. 第一节\n\n正文一\n\n## 2. 第二节\n\n正文二\n',
  loading: false,
  error: '',
  onSaveSection: async () => undefined,
  onAppend: async () => undefined,
  onOptimize: async draft => draft,
  onReload: () => undefined,
  onClose: () => undefined
}

describe('顶栏开发规则按钮（仅主帐号可见）与规则卡片弹窗', () => {
  it('开发规则按钮位于设置与退出之间、带前置内联图标且被 profile?.isOwner 条件包裹', () => {
    expect(settingsIndex).toBeGreaterThan(-1)
    expect(ruleButtonIndex).toBeGreaterThan(settingsIndex)
    expect(quitIndex).toBeGreaterThan(ruleButtonIndex)
    const beforeButton = appSource.slice(appSource.lastIndexOf('{profile?.isOwner', ruleButtonIndex), ruleButtonIndex)
    expect(beforeButton).toContain('{profile?.isOwner&&')
    expect(beforeButton).toContain('<button type="button" title="开发规则" onClick={()=>setDevRuleModalOpen(true)}><svg viewBox="0 0 24 24" aria-hidden="true">')
    expect(beforeButton.endsWith('</svg>')).toBe(true)
    expect(beforeButton.length).toBeLessThan(420)
  })

  it('App 维护子页签上下文并挂载 DevRuleModal，调用 saveSection / append / optimize 桥接', () => {
    expect(appSource).toContain('<DevRuleModal')
    expect(appSource).toContain('onDevRuleContextChange')
    expect(appSource).toContain('resolveDevRuleKey')
    expect(appSource).toContain('activeTab: activeTabState')
    expect(appSource).toContain('devRules.saveSection')
    expect(appSource).toContain('devRules.append')
    expect(appSource).toContain('devRules.optimize')
  })

  it('preload、global.d.ts 接线 devRules 新通道且不再暴露整篇覆盖写', () => {
    expect(preloadSource).toContain("ipcRenderer.invoke('dev-rules:read'")
    expect(preloadSource).toContain("ipcRenderer.invoke('dev-rules:save-section'")
    expect(preloadSource).toContain("ipcRenderer.invoke('dev-rules:append'")
    expect(preloadSource).toContain("ipcRenderer.invoke('dev-rules:optimize'")
    expect(preloadSource).not.toContain("ipcRenderer.invoke('dev-rules:write'")
    expect(globalSource).toContain('devRules: {')
    expect(mainSource).toContain('registerDevRulesIpc({')
  })

  it('弹窗在无规则映射页显示「本页暂未配置开发规则」，不渲染编辑框', () => {
    const html = renderToStaticMarkup(<DevRuleModal {...baseProps} pageKey={null} />)
    expect(html).toContain('本页暂未配置开发规则')
    expect(html).not.toContain('<textarea')
  })

  it('有规则页按 ## 渲染独立规则卡默认预览态（每卡有编辑本卡），底部新增规则框保留编辑框与输入优化', () => {
    const html = renderToStaticMarkup(<DevRuleModal {...baseProps} />)
    expect(html).toContain('docs/dev-rules/ebay-title.md')
    expect(html.split('class="dev-rule-card"').length - 1).toBe(2)
    expect(html).toContain('正文一')
    expect(html).toContain('正文二')
    expect(html.split('class="dev-rule-preview"').length - 1).toBe(2)
    expect(html.split('>编辑本卡</button>').length - 1).toBe(2)
    expect(html.split('>输入优化</button>').length - 1).toBe(1)
    expect(html).not.toContain('>保存本卡</button>')
    expect(html).toContain('新增规则')
    expect(html).toContain('添加规则')
    const closed = renderToStaticMarkup(<DevRuleModal {...baseProps} open={false} />)
    expect(closed).toBe('')
  })

  it('AGENTS.md 登记强制先读规则条款，首篇 ebay-title.md 已生成实质规则内容', () => {
    const agents = readFileSync(agentsPath, 'utf8')
    expect(agents).toContain('docs/dev-rules/ebay-title.md')
    expect(agents).toContain('开发规则')
    expect(agents).toContain('新规则沉淀与冲突保存')
    expect(agents).toContain('适用场景')
    expect(agents).toContain('并存追加')
    expect(agents).toContain('本次特例')
    const ruleDoc = readFileSync(ruleDocPath, 'utf8')
    expect(ruleDoc).toContain('80')
    expect(ruleDoc.length).toBeGreaterThan(1500)
  })

  it('AI 优化其余 4 个子模式规则文件已落盘（追加云同步节后标题 9 节、描述 5 节、视频/售价各 6 节、图片加显性化与传输层节 8 节）且 AGENTS.md 映射表 5 行齐全', () => {
    const agents = readFileSync(agentsPath, 'utf8')
    for (const [key, label] of [
      ['ebay-title', '标题优化'],
      ['ebay-content', '描述优化'],
      ['ebay-image', '图片优化'],
      ['ebay-video', '视频生成'],
      ['ebay-pricing', '售价设定']
    ] as const) {
      expect(agents).toContain(`\`${key}\``)
      expect(agents).toContain(`optimizeMode='${key.replace('ebay-', '')}'`)
      const doc = readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${key}.md`), 'utf8')
      expect(doc).toContain(`# 开发规则：AI跨境（eBay平台）→ AI优化 → ${label}`)
      expect(doc).toContain(`pageKey：\`${key}\``)
      expect(doc.match(/^## /gm)).toHaveLength(key === 'ebay-title' ? 9 : key === 'ebay-content' ? 5 : key === 'ebay-image' ? 8 : 6)
    }
  })

  it('5 个一级栏目规则文件已落盘（店铺浏览 4 节，其余 4 页追加云同步节后各 5 节）且 AGENTS.md 映射表共 10 行齐全', () => {
    const agents = readFileSync(agentsPath, 'utf8')
    const mappingRows = agents.split('\n').filter(line => /^\| `ebay-[a-z]+` \|/.test(line))
    expect(mappingRows).toHaveLength(10)
    for (const [key, tab, label] of [
      ['ebay-browser', 'browser', '店铺浏览'],
      ['ebay-local', 'local', '本地产品'],
      ['ebay-premium', 'premium', '优品仓库'],
      ['ebay-publish', 'publish', '线上发布'],
      ['ebay-library', 'library', '线上产品']
    ] as const) {
      expect(agents).toContain(`| \`${key}\` |`)
      expect(agents).toContain(`activeTab='${tab}'`)
      expect(agents).toContain(`docs/dev-rules/${key}.md`)
      const doc = readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${key}.md`), 'utf8')
      expect(doc).toContain(`# 开发规则：AI跨境（eBay平台）→ ${label}`)
      expect(doc).toContain(`pageKey：\`${key}\``)
      expect(doc.match(/^## /gm)).toHaveLength(key === 'ebay-browser' ? 4 : key === 'ebay-library' ? 13 : key === 'ebay-local' ? 9 : 6)
    }
  })

  it('跨机云同步总纲 ebay-cloud-sync 已落盘（4 个标准 ## 卡）且 9 页已追加续编号云同步节并接入弹窗下拉与 AGENTS 同读约定', () => {
    const key = EBAY_CLOUD_SYNC_RULE_KEY
    const entry = DEV_RULE_REGISTRY[key]
    expect(entry).toBeDefined()
    expect(entry.label).toBe('AI跨境（eBay平台）→ 跨机云同步总纲')
    expect(resolveDevRuleKey({ page: 'ebay', subTab: 'cloud-sync' })).toBe(key)
    expect(resolveDevRuleKey({ page: 'ebay', ebayTab: 'local' })).toBe('ebay-local')

    const agents = readFileSync(agentsPath, 'utf8')
    expect(agents).toContain('必须同时完整阅读并遵守 `docs/dev-rules/ebay-cloud-sync.md`')
    const row = agents.split('\n').find(line => line.startsWith(`| \`${key}\` |`))
    expect(row).toBeDefined()
    expect(row).toMatch(/^\| `[a-z0-9-]+` \| .+ \| `docs\/dev-rules\/[a-z0-9-]+\.md` \|$/)
    expect(row).toContain("page='ebay'")

    const doc = readFileSync(path.resolve(__dirname, '../../../docs/dev-rules/ebay-cloud-sync.md'), 'utf8')
    expect(doc.startsWith(`# 开发规则：${entry.label}\n`)).toBe(true)
    expect(doc).toContain(`pageKey：\`${key}\`　对应文件：\`docs/dev-rules/${key}.md\``)
    expect(doc).toContain('本文件由主帐号在顶栏「开发规则」维护')
    expect(doc.match(/^## .*$/gm)).toEqual([
      '## 1. 页面定位与代码锚点',
      '## 2. 流程框架与上下游衔接',
      '## 3. 硬门禁与禁止事项',
      '## 4. 错误文案与持久化边界',
      '## 5. 首同步墓碑保护与线上产品缓存新鲜度例外',
      '## 6. 目录同步先写服务端真源与分块推送门禁',
      '## 7. 本 APP 上架台账跨机共享与 listings 范围清理例外',
      '## 8. 线上产品店铺在售全集同步对台账过滤的并存例外',
      '## 9. 商品列表分页栏与每页条数本机记忆'
    ])
    expect(doc).not.toContain('功能建设中')
    expect(doc.length).toBeGreaterThan(1200)
    for (const needle of ['externalStoreKey', 'computeEbayExternalStoreKey', 'baseUpdatedAt', 'storeScope', 'localPath', '主进程 DB']) {
      expect(doc).toContain(needle)
    }

    expect([...EBAY_CLOUD_SYNC_PAGE_KEYS].sort()).toEqual([
      'ebay-content', 'ebay-image', 'ebay-library', 'ebay-local', 'ebay-premium', 'ebay-pricing', 'ebay-publish', 'ebay-title', 'ebay-video'
    ])
    for (const pageKey of EBAY_CLOUD_SYNC_PAGE_KEYS) {
      const pageDoc = readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${pageKey}.md`), 'utf8')
      const headings = pageDoc.match(/^## .*$/gm) ?? []
      expect(headings.some(h => h.includes('跨机云同步'))).toBe(true)
      const expectedLength = pageKey === 'ebay-title' ? 9 : pageKey === 'ebay-library' ? 13 : pageKey === 'ebay-local' ? 9 : pageKey === 'ebay-content' ? 5 : pageKey === 'ebay-image' ? 8 : 6
      expect(headings).toHaveLength(expectedLength)
      expect(pageDoc).toContain('`docs/dev-rules/ebay-cloud-sync.md`')
    }
    expect(EBAY_CLOUD_SYNC_RULE_OPTIONS).toEqual([{ pageKey: 'ebay-cloud-sync', label: '跨机云同步总纲' }])
    expect(appSource).toContain('EBAY_CLOUD_SYNC_PAGE_KEYS.has(pagePublicDevRuleKey)')
    expect(appSource).toContain('...EBAY_CLOUD_SYNC_RULE_OPTIONS')
  })

  it('货盘采集/我的货盘/AI参谋/系统管理/货盘仓库/AI员工/AI美工/AI视频 32 篇规则已落盘（除 system-admin-members 已确认追加第 5、6、7、8、9、10 节、system-admin-crawler 已确认追加第 5、6 节、my-pallet-all 与 my-pallet-region 与 collect-eliminated 与 collect-review 与 warehouse-region 已确认追加第 5 节、collect-selection 已确认追加第 6 节、warehouse-all 已追加第 5、6、7、8、9、10 节、warehouse-inbound 已追加第 5、6、7 节外各 4 个 ## 卡）且 AGENTS.md 映射表共 71 行（含 2 篇平台独立规则样板、1 篇 eBay 云同步总纲与 1 篇 APP 总开发规则）', () => {
    const keys = [
      'collect-home', 'collect-tasks', 'collect-candidates', 'collect-selection', 'collect-comparison', 'collect-review', 'collect-eliminated',
      'my-pallet-all', 'my-pallet-region', 'my-pallet-arriving', 'my-pallet-delisted',
      'online-advisor',
      'system-admin-members', 'system-admin-review', 'system-admin-crawler', 'system-admin-org',
      'warehouse-inbound', 'warehouse-all', 'warehouse-region', 'warehouse-new', 'warehouse-hot',
      'warehouse-seasonal', 'warehouse-promo', 'warehouse-arriving', 'warehouse-delisted',
      'employee-researcher', 'employee-listing', 'employee-guardian',
      'art-image-studio', 'art-realshift', 'video-watch-skill', 'video-resource2skill'
    ]
    const agents = readFileSync(agentsPath, 'utf8')
    const mappingRows = agents.split('\n').filter(line => /^\| `[a-z0-9-]+` \| .+ \| `docs\/dev-rules\/[a-z0-9-]+\.md` \|$/.test(line))
    expect(mappingRows).toHaveLength(71)
    for (const key of keys) {
      const entry = DEV_RULE_REGISTRY[key]
      expect(entry).toBeDefined()
      expect(entry.fileName).toBe(`${key}.md`)
      expect(entry.relativePath).toBe(`docs/dev-rules/${key}.md`)
      expect(agents).toContain(`| \`${key}\` |`)
      expect(agents).toContain(`docs/dev-rules/${key}.md`)
      const doc = readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${key}.md`), 'utf8')
      expect(doc).toContain(`# 开发规则：${entry.label}`)
      expect(doc).toContain(`pageKey：\`${key}\`　对应文件：\`docs/dev-rules/${key}.md\``)
      expect(doc).toContain('本文件由主帐号在顶栏「开发规则」维护')
      const paginationSectionCounts: Record<string, number> = { 'collect-tasks': 7, 'collect-candidates': 6, 'collect-selection': 6, 'collect-comparison': 5, 'collect-review': 6, 'collect-eliminated': 6, 'my-pallet-all': 6, 'my-pallet-region': 6, 'my-pallet-delisted': 5, 'warehouse-inbound': 8, 'warehouse-all': 11, 'warehouse-region': 6, 'warehouse-new': 6, 'warehouse-delisted': 6, 'employee-researcher': 5, 'employee-listing': 5, 'employee-guardian': 5, 'system-admin-members': 10, 'system-admin-crawler': 6 }
      expect(doc.match(/^## /gm)).toHaveLength(paginationSectionCounts[key] ?? 4)
      expect(doc).not.toContain('功能建设中')
      expect(doc.length).toBeGreaterThan(1200)
    }
  })

  it('货盘平台独立规则 collect-platform-gigacloud（已确认追加第 5、6、7、8 节）/ collect-platform-saleyee（4 个标准 ## 卡）已落盘且 AGENTS.md 写明平台隔离阅读与修改边界', () => {
    const agents = readFileSync(agentsPath, 'utf8')
    const expectedHeadings = [
      '## 1. 页面定位与代码锚点',
      '## 2. 流程框架与上下游衔接',
      '## 3. 硬门禁与禁止事项',
      '## 4. 错误文案与持久化边界'
    ]
    const gigaExtraHeadings = [
      '## 5. 重读报错、三卡事实合并、历史淘汰补迁与小批风控即停',
      '## 6. 重读匿名登录墙判定与大健云仓专属会话登录引导（修正 §5 中 IE浏览 引导口径）',
      '## 7. 共建共享商品池与正式入库合并展示（对 collect-review 正式仓单一 ACTIVE 口径的平台细化）',
      '## 8. 大健会话恢复真实页面闸（防 about:blank 误判在线白屏）'
    ]
    const specs = [
      { key: 'collect-platform-gigacloud', label: '货盘采集 → 平台独立规则 → 大健云仓', scope: "supplyGroup='GIGACLOUD'", needles: ['gigab2b.com', 'persist:supply:GIGACLOUD:default', 'startCollector', 'confirmCollector', 'collectGigaList', 'menu.collect.gigacloud', 'GIGA_INDEX'] },
      { key: 'collect-platform-saleyee', label: '货盘采集 → 平台独立规则 → 赛盈', scope: "supplyGroup='SALEYEE_*'", needles: ['SALEYEE_NA', 'SALEYEE_EU', 'www.saleyee.com', 'saleyee.com', 'persist:supply-site:saleyee.com', 'COLLECTOR_ADAPTERS', '.goods_box', String.raw`-p\\d+\\.html$`, 'menu.collect.saleyeena'] }
    ]
    for (const { key, label, scope, needles } of specs) {
      const entry = DEV_RULE_REGISTRY[key]
      expect(entry).toBeDefined()
      expect(entry.label).toBe(label)
      expect(entry.fileName).toBe(`${key}.md`)
      expect(entry.relativePath).toBe(`docs/dev-rules/${key}.md`)
      const row = agents.split('\n').find(line => line.startsWith(`| \`${key}\` |`))
      expect(row).toBeDefined()
      expect(row).toMatch(new RegExp(`^\\| \`${key}\` \\| .+ \\| \`docs/dev-rules/${key}\\.md\` \\|$`))
      expect(row).toContain("page='ai-collect'")
      expect(row).toContain(scope)

      const doc = readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${key}.md`), 'utf8')
      expect(doc.startsWith(`# 开发规则：${label}\n`)).toBe(true)
      expect(doc).toContain(`pageKey：\`${key}\`　对应文件：\`docs/dev-rules/${key}.md\``)
      expect(doc).toContain('本文件由主帐号在顶栏「开发规则」维护')
      expect(doc.match(/^## .*$/gm)).toEqual(key === 'collect-platform-gigacloud' ? [...expectedHeadings, ...gigaExtraHeadings] : expectedHeadings)
      expect(doc.length).toBeGreaterThan(1200)
      expect(doc).not.toContain('功能建设中')
      for (const needle of needles) expect(doc, `${key} 缺少事实锚点 ${needle}`).toContain(needle)
    }
    expect(agents).toContain('resolveCollectPlatformRuleKey')
    expect(agents).toContain('改平台专属代码须同读公共规则+本平台规则')
    expect(agents).toContain('改规则只写本平台文件')
    for (const publicKey of ['collect-home', 'collect-tasks', 'collect-candidates', 'collect-selection', 'collect-comparison', 'collect-review', 'collect-eliminated']) {
      expect(resolveDevRuleKey({ page: { 'collect-home': 'ai-collect', 'collect-tasks': 'tasks', 'collect-candidates': 'ozon', 'collect-selection': 'comparison', 'collect-comparison': 'sourcing', 'collect-review': 'review', 'collect-eliminated': 'eliminated' }[publicKey]! })).toBe(publicKey)
    }
  })

  it('AI员工/AI美工/AI视频 7 篇按岗位或独立 page 建规则（不拆 AIEmployee 内部子 tab，定位列写明 page 取值）', () => {
    const agents = readFileSync(agentsPath, 'utf8')
    const expectedPages: Record<string, string> = {
      'employee-researcher': 'ai-employee-workspace',
      'employee-listing': 'ai-employee-listing',
      'employee-guardian': 'ai-employee-guardian',
      'art-image-studio': 'image-studio',
      'art-realshift': 'realshift',
      'video-watch-skill': 'ai-video-watch',
      'video-resource2skill': 'ai-video-resource'
    }
    for (const [key, pageValue] of Object.entries(expectedPages)) {
      const entry = DEV_RULE_REGISTRY[key]
      expect(entry).toBeDefined()
      const row = agents.split('\n').find(line => line.startsWith(`| \`${key}\` |`))
      expect(row).toBeDefined()
      expect(row).toContain(`page='${pageValue}'`)
      expect(row).toContain(`docs/dev-rules/${key}.md`)
      const doc = readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${key}.md`), 'utf8')
      expect(doc).toContain(`# 开发规则：${entry.label}`)
      expect(doc).toContain(`pageKey：\`${key}\`　对应文件：\`docs/dev-rules/${key}.md\``)
      expect(doc.match(/^## /gm)).toHaveLength(key.startsWith('employee-') ? 5 : 4)
      expect(doc).not.toContain('功能建设中')
      expect(doc.length).toBeGreaterThan(1200)
    }
    expect(appSource).not.toContain('onDevRuleTabChange={setAiEmployeeRuleTab}')
  })

  it('IE浏览/AI跨境首页/AI员工Hub/搜索采集/AI星球/AI总部/模型广场等 12 篇规则已落盘且纯按 page 定位', () => {
    const agents = readFileSync(agentsPath, 'utf8')
    const expectedPages: Record<string, string> = {
      'ie-browser': 'ie-browser',
      'crossborder-home': 'ai-crossborder',
      'employee-hub': 'ai-employee',
      'search-collect-home': 'ai-search-collect',
      'search-collect-ebay': 'ebay-search-collect',
      'ai-planet-home': 'ai-planet',
      'ai-hq-home': 'ai-hq',
      'hq-llm-keys': 'llm-keys',
      'hq-amazon-data-source': 'amazon-data-source',
      'hq-linduo-mall': 'linduo-mall',
      'hq-bailian-mall': 'bailian-mall',
      'advisor-sample-library': 'ai-sample-library'
    }
    for (const [key, pageValue] of Object.entries(expectedPages)) {
      const entry = DEV_RULE_REGISTRY[key]
      expect(entry).toBeDefined()
      expect(entry.fileName).toBe(`${key}.md`)
      expect(entry.relativePath).toBe(`docs/dev-rules/${key}.md`)
      const row = agents.split('\n').find(line => line.startsWith(`| \`${key}\` |`))
      expect(row).toBeDefined()
      expect(row).toMatch(/^\| `[a-z0-9-]+` \| .+ \| `docs\/dev-rules\/[a-z0-9-]+\.md` \|$/)
      expect(row).toContain(`page='${pageValue}'`)
      expect(row).toContain(`docs/dev-rules/${key}.md`)
      const doc = readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${key}.md`), 'utf8')
      expect(doc.startsWith(`# 开发规则：${entry.label}\n`)).toBe(true)
      expect(doc).toContain(`pageKey：\`${key}\`　对应文件：\`docs/dev-rules/${key}.md\``)
      expect(doc).toContain('本文件由主帐号在顶栏「开发规则」维护')
      const expectedHeadings = [
        '## 1. 页面定位与代码锚点',
        '## 2. 流程框架与上下游衔接',
        '## 3. 硬门禁与禁止事项',
        '## 4. 错误文案与持久化边界'
      ]
      if (key === 'employee-hub' || key === 'search-collect-ebay') expectedHeadings.push('## 5. 商品列表分页栏与每页条数本机记忆')
      if (key === 'hq-linduo-mall') expectedHeadings.push('## 5. 模型分配弹窗等级授权隔离与保存门禁', '## 6. 个人偏好弹窗写入互斥与特例刷新一致性', '## 7. 模型分配权限收紧为 role.manage（并存例外节，优先于 L11/L24/L34 中模型分配门禁口径）')
      expect(doc.match(/^## /gm)).toHaveLength(expectedHeadings.length)
      expect(doc.match(/^## .*$/gm)).toEqual(expectedHeadings)
      expect(doc).not.toContain('功能建设中')
      expect(doc.length).toBeGreaterThan(1200)
    }
    expect(appSource).not.toContain('setIeBrowserRuleTab')
    expect(appSource).not.toContain('setSearchCollectRuleTab')
    expect(appSource).not.toContain('setHqRuleTab')
  })

  it('剩余 12 个真实可达独立 page 规则已落盘（除 article-crawler 已确认追加第 5、6、7、8、9、10、11、12、13、14、15 节外各 4 个标准 ## 卡）且交叉引用已勘误、5 个非落地页不映射', () => {
    const expected: Array<{ key: string; pageValue: string; label: string; mustContain: string[] }> = [
      { key: 'ops-knowledge', pageValue: 'ops-knowledge', label: 'AI星球 → 知识库', mustContain: ['KnowledgeHub', 'menu.planet.ops', "setPage('ai-employee')"] },
      { key: 'compliance-knowledge', pageValue: 'compliance-knowledge', label: 'AI总部 → 合规知识库', mustContain: ['ComplianceKnowledgePage', 'menu.planet.compliance', 'ai-planet'] },
      { key: 'cb-news', pageValue: 'cb-news', label: 'AI星球 → CB资讯', mustContain: ['menu.cb-news', 'hidden: true', 'CB资讯'] },
      { key: 'ai-tasks', pageValue: 'ai-tasks', label: 'AI总部 → AI任务', mustContain: ['menu.tasks', 'aiModuleNav', 'AI任务'] },
      { key: 'finance', pageValue: 'finance', label: 'AI总部 → AI财务', mustContain: ['menu.hq.finance', '财务成本利润台账', '查看采购发货'] },
      { key: 'procurement', pageValue: 'procurement', label: 'AI财务 → 采购与履约数据库', mustContain: ['采购与履约数据库', '查看AI发布', '查看采购发货'] },
      { key: 'ai-support', pageValue: 'ai-support', label: 'AI总部 → AI客服', mustContain: ['AiSupportFramework', 'menu.hq.support', 'L2884'] },
      { key: 'feishu', pageValue: 'feishu', label: 'AI总部 → AI飞书', mustContain: ['FeishuBotPage', 'menu.hq.feishu', 'activeTask'] },
      { key: 'article-crawler', pageValue: 'article-crawler', label: 'AI总部 → 文章抓取', mustContain: ['ArticleCrawlerPanel', 'menu.hq.crawler', 'onBrowserSurface'] },
      { key: 'ai-video-home', pageValue: 'ai-video', label: 'AI视频 → 栏目首页', mustContain: ['menu.video', 'Watch Skill', 'Resource2Skill', 'L2732', 'L2738'] },
      { key: 'catalog', pageValue: 'catalog', label: '货盘采集 → 目录管理', mustContain: ['CatalogManager', '目录管理', 'usagePaths'] },
      { key: 'publishing', pageValue: 'publishing', label: 'AI发布工作台', mustContain: ['PublishingWorkspace', 'imageMarketplaceSelection', '查看AI发布'] }
    ]
    const agents = readFileSync(agentsPath, 'utf8')
    for (const { key, pageValue, label, mustContain } of expected) {
      const entry = DEV_RULE_REGISTRY[key]
      expect(entry).toBeDefined()
      expect(entry.fileName).toBe(`${key}.md`)
      expect(entry.relativePath).toBe(`docs/dev-rules/${key}.md`)
      expect(entry.label).toBe(label)
      expect(resolveDevRuleKey({ page: pageValue })).toBe(key)
      expect(resolveDevRuleKey({ page: pageValue, subTab: 'home', ebayTab: 'optimize', optimizeMode: 'title' })).toBe(key)
      const row = agents.split('\n').find(line => line.startsWith(`| \`${key}\` |`))
      expect(row).toBeDefined()
      expect(row).toMatch(new RegExp(`^\\| \`${key}\` \\| .+ \\| \`docs/dev-rules/${key}\\.md\` \\|$`))
      expect(row).toContain(`page='${pageValue}'`)
      const doc = readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${key}.md`), 'utf8')
      expect(doc.startsWith(`# 开发规则：${label}\n`)).toBe(true)
      expect(doc).toContain(`pageKey：\`${key}\`　对应文件：\`docs/dev-rules/${key}.md\``)
      expect(doc).toContain('本文件由主帐号在顶栏「开发规则」维护')
      const expectedHeadings = [
        '## 1. 页面定位与代码锚点',
        '## 2. 流程框架与上下游衔接',
        '## 3. 硬门禁与禁止事项',
        '## 4. 错误文案与持久化边界'
      ]
      if (key === 'article-crawler') expectedHeadings.push('## 5. 行号锚点与交叉引用勘误', '## 6. Compose v1/v2 参数分流与旧已知 bug 口径废止', '## 7. 抓取产物解析与上传字段勘误及 front matter 落盘回读修复', '## 8. 打开安装与数据目录异步等待及失败透传口径', '## 9. MaxKB 同步空 docId 失败计入与计数口径勘误', '## 10. 配置并发初始化去重与 dataDir 联动 trim 口径', '## 11. 配置文件原子落盘、并发串行写与选目录初始化口径', '## 12. start 并发去重、上传失败原因兜底与大写扩展名去后缀口径', '## 13. start 子进程 stdout 排空、非字符串上传路径兜底与 status 并行探测口径', '## 14. extractByUrl 字段类型容错、配置读盘净化与 which 超时口径', '## 15. start stderr 流式 UTF-8 解码定长尾部窗口与 extractByUrl markdown 类型兜底口径')
      if (key === 'publishing') expectedHeadings.push('## 5. 商品列表分页栏与每页条数本机记忆')
      expect(doc.match(/^## .*$/gm)).toEqual(expectedHeadings)
      expect(doc.length).toBeGreaterThan(1200)
      for (const needle of mustContain) expect(doc, `${key} 缺少事实锚点 ${needle}`).toContain(needle)
    }
    for (const deadPage of ['dashboard', 'ai-advisor', 'ai-art', 'warehouse-dashboard', 'erp-collect']) {
      expect(resolveDevRuleKey({ page: deadPage })).toBeNull()
    }
    const planetDoc = readFileSync(path.resolve(__dirname, '../../../docs/dev-rules/ai-planet-home.md'), 'utf8')
    expect(planetDoc).not.toContain('最终 IIFE 无返回')
    expect(planetDoc).not.toContain('主内容区呈空白')
    expect(planetDoc).not.toContain('无渲染分支')
    expect(planetDoc).toContain('`cb-news`')
    const hqDoc = readFileSync(path.resolve(__dirname, '../../../docs/dev-rules/ai-hq-home.md'), 'utf8')
    expect(hqDoc).not.toContain('未单独建规则')
  })

  it('子组件内部 tab 经 onDevRuleTabChange 上报 App 并作为 subTab 参与规则解析', () => {
    const read = (rel: string) => readFileSync(path.resolve(__dirname, rel), 'utf8')
    const palletSource = read('../erp/PalletWarehousePage.tsx')
    const adminSource = read('../SystemAdmin.tsx')
    expect(palletSource).toContain('onDevRuleTabChange')
    expect(palletSource).toContain('onDevRuleTabChange(hubTab)')
    expect(adminSource).toContain('onDevRuleTabChange')
    expect(adminSource).toContain('onDevRuleTabChange(tab)')
    expect(adminSource).toContain('onDevRuleTabChange(null)')
    expect(appSource).toContain('onDevRuleTabChange={setMyPalletRuleTab}')
    expect(appSource).toContain('onDevRuleTabChange={setWarehouseRuleTab}')
    expect(appSource).toContain('warehouseRuleTab')
    expect(appSource).toContain('onDevRuleTabChange={setSystemAdminRuleTab}')
    expect(appSource).toContain('subTab:')
    const sharedSource = read('../../shared/devRules.ts')
    expect(sharedSource).toContain('subTab?: string | null')
  })

  it('跨境导航站独立门户规则 crossborder-nav-portal 已落盘、注册映射并经 IE浏览活动网址真实可达', () => {
    const key = 'crossborder-nav-portal'
    const entry = DEV_RULE_REGISTRY[key]
    expect(entry).toBeDefined()
    expect(entry.label).toBe('跨境导航站（独立门户）')
    expect(entry.fileName).toBe(`${key}.md`)
    expect(entry.relativePath).toBe(`docs/dev-rules/${key}.md`)
    expect(resolveDevRuleKey({ page: 'ie-browser', subTab: 'nav-portal' })).toBe(key)
    expect(resolveDevRuleKey({ page: 'ie-browser' })).toBe('ie-browser')
    expect(resolveDevRuleKey({ page: 'ai-hq' })).toBe('ai-hq-home')

    const agents = readFileSync(agentsPath, 'utf8')
    const row = agents.split('\n').find(line => line.startsWith(`| \`${key}\` |`))
    expect(row).toBeDefined()
    expect(row).toMatch(/^\| `[a-z0-9-]+` \| .+ \| `docs\/dev-rules\/[a-z0-9-]+\.md` \|$/)
    expect(row).toContain("page='ie-browser'")
    expect(row).toContain("subTab='nav-portal'")
    expect(row).toContain('crossborder-nav/RULES.md')

    const doc = readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${key}.md`), 'utf8')
    expect(doc.startsWith(`# 开发规则：跨境导航站（独立门户）\n`)).toBe(true)
    expect(doc).toContain(`pageKey：\`${key}\`　对应文件：\`docs/dev-rules/${key}.md\``)
    expect(doc).toContain('本文件由主帐号在顶栏「开发规则」维护')
    expect(doc.match(/^## .*$/gm)).toEqual([
      '## 1. 页面定位与代码锚点',
      '## 2. 流程框架与上下游衔接',
      '## 3. 硬门禁与禁止事项',
      '## 4. 错误文案与持久化边界'
    ])
    expect(doc).not.toContain('功能建设中')
    expect(doc).not.toContain('eyJhbGciOi')
    expect(doc.length).toBeGreaterThan(1200)
    for (const needle of [
      'crossborder-nav/RULES.md',
      'tokenVersion',
      'pg_advisory_xact_lock',
      'ACTIVE',
      'P2025',
      'try/catch',
      'attempts',
      'origin',
      'ADMIN',
      'token'
    ]) {
      expect(doc, `${key} 缺少核心条款锚点 ${needle}`).toContain(needle)
    }

    expect(appSource).toContain('onDevRuleTabChange={setIeBrowserNavRuleTab}')
    expect(appSource).toContain("page==='ie-browser'?ieBrowserNavRuleTab")
    expect(appSource).not.toContain('setIeBrowserRuleTab')
    const ieSource = readFileSync(path.resolve(__dirname, '../IEBrowserPanel.tsx'), 'utf8')
    expect(ieSource).toContain('onDevRuleTabChange')
    expect(ieSource).toContain("'nav-portal'")
  })
})
