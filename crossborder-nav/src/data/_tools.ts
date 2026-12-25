// ===== 跨境工具专页数据（方案1：延续首页风格） =====
// logo 为 './logos/x' 相对资源，由页面用 asset(base) 解析为部署绝对路径

export type ToolCat = 'select' | 'source' | 'forwarder' | 'utility'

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
  { key: 'utility', name: '跨境工具' },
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
  {
    id: 'hero-sms',
    name: 'HERO短信',
    url: 'https://hero-sms.com/cn',
    desc: '海外短信验证码接收平台，支持多国号码在线接码',
    cat: 'utility',
    logo: './logos/b93f0bdddb084880.png',
  },
  {
    id: 'siguachuhai-2fa',
    name: '2FA验证站',
    url: 'https://siguachuhai.com/2fa/',
    desc: '两步验证辅助工具站，验证码生成与接码指引',
    cat: 'utility',
    logo: './logos/924833d3b973df22.png',
  },
  {
    id: '2fa-cn',
    name: '2FA验证网',
    url: 'https://2fa.cn/',
    desc: '2FA 两步验证辅助站，提供验证码相关工具',
    cat: 'utility',
    logo: '',
  },
  {
    id: 'gmail',
    name: 'Google邮箱',
    url: 'https://gmail.com/',
    desc: 'Google 官方邮箱，跨境账号注册与邮件往来主力邮箱',
    cat: 'utility',
    logo: './logos/7b5acc44c5be5645.png',
  },
  {
    id: 'yilian-vpn',
    name: '易连VPN',
    url: 'https://yilian.vp99.top/',
    desc: '易连机场节点服务，跨境网络加速与线路订阅',
    cat: 'utility',
    logo: '',
  },
  {
    id: 'sakuracat',
    name: 'SakuraCat',
    url: 'https://sakura-cat-cdn1.com',
    desc: 'SakuraCat 机场节点服务，多线路跨境网络加速',
    cat: 'utility',
    logo: './logos/48933fb7b8a191ce.png',
  },
  {
    id: 'lilisi-vpn',
    name: '莉莉丝VPN',
    url: 'https://www.lilisi.cc/#/register?code=rinC1NTI',
    desc: '莉莉丝机场节点服务，注册邀请链接直达',
    cat: 'utility',
    logo: '',
  },
  {
    id: 'bwh-vpn',
    name: '搬瓦工VPN',
    url: 'https://bwh81.net',
    desc: '搬瓦工 BandwagonHost VPS 与网络线路服务',
    cat: 'utility',
    logo: '',
  },
  {
    id: 'clash-verge',
    name: 'Clash Vergo',
    url: 'https://share.feijipan.com/s/kRamYE6T',
    desc: 'Clash Verge 客户端分享下载（飞机盘链接）',
    cat: 'utility',
    logo: './logos/b0635758b1e6d0b1.png',
  },
  {
    id: 'ip111',
    name: 'IP地址查询',
    url: 'https://ip111.cn/',
    desc: '本机 IP 与归属地查询，检测代理出口与网络环境',
    cat: 'utility',
    logo: '',
  },
  {
    id: 'immersive-translate',
    name: '沉浸式翻译',
    url: 'https://immersivetranslate.com/zh-Hans/',
    desc: '双语对照网页翻译插件，支持 PDF 与视频字幕翻译',
    cat: 'utility',
    logo: './logos/99cc7e971fc0243e.png',
  },
]
