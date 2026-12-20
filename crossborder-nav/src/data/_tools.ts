// ===== 跨境工具专页数据（方案1：延续首页风格） =====
// logo 为 './logos/x' 相对资源，由页面用 asset(base) 解析为部署绝对路径

export type ToolCat = 'select' | 'source' | 'forwarder'

export interface Tool {
  id: string
  name: string
  url: string
  desc: string
  cat: ToolCat
  logo: string
}

export const TOOL_CATS: { key: ToolCat | 'all'; name: string }[] = [
  { key: 'all', name: '全部' },
  { key: 'select', name: '选品分析' },
  { key: 'source', name: '跨境ERP' },
  { key: 'forwarder', name: '跨境货代' },
]

export const TOOLS: Tool[] = [
  {
    id: 'sellersprite',
    name: '卖家精灵',
    url: 'https://www.sellersprite.com/',
    desc: '亚马逊选品与关键词数据工具，市场调研、竞品分析、关键词反查一站完成',
    cat: 'select',
    logo: './logos/ce7795a8ec200daf.png',
  },
  {
    id: 'aibuy',
    name: '1688插件',
    url: 'https://aibuy.1688.com/',
    desc: '1688 官方跨境采购插件，汇率一键换算、多语言翻译、以图找同款',
    cat: 'source',
    logo: './logos/1d637a875faea55e.png',
  },
  {
    id: 'air1688',
    name: '1688跨境选品',
    url: 'https://air.1688.com/app/1688-lp/landing-page/index.html',
    desc: '1688 AI 智能选品，按销售站点与销量追踪爆款趋势，支持批量图搜',
    cat: 'select',
    logo: './logos/8a91190fd890a67d.png',
  },
  {
    id: 'miaoshou-erp',
    name: '妙手ERP',
    url: 'https://erp.91miaoshou.com/',
    desc: '跨境电商 ERP，采集、刊登、定价、营销、订单一站式管理',
    cat: 'source',
    logo: './logos/6fe429805dc9f19d.png',
  },
  {
    id: 'miaoshou-tms',
    name: '妙手ERP货代',
    url: 'https://erp.91miaoshou.com/tms.html',
    desc: '货代打包、代贴单、代发货，支持 TikTok、Shopee、OZON、美客多等平台',
    cat: 'forwarder',
    logo: './logos/6fe429805dc9f19d.png',
  },
  {
    id: 'huoxiaoyi',
    name: '货小易',
    url: 'https://www.huoxiaoyi.com/',
    desc: '跨境电商订单代打包管理系统，支持 TikTok、Shopee 等平台',
    cat: 'forwarder',
    logo: './logos/88ec74bc5649eb25.png',
  },
]
