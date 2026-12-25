// 从 crossborder-nav 静态数据导出 prisma/seed-data.json（一次性生成、入库，部署不依赖前端源码目录）
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { REGIONS } from '../../crossborder-nav/src/data/_regions.ts'
import { TOOL_CATS, TOOLS } from '../../crossborder-nav/src/data/_tools.ts'
import { PLATFORM_DETAILS } from '../../crossborder-nav/src/data/_platformDetails.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const categories = []
const sites = []

REGIONS.forEach((r, i) => {
  const code = `platform-${i + 1}`
  categories.push({ code, name: r.title, kind: 'PLATFORM', sort: i })
  r.sites.forEach((s, j) => {
    const detail = PLATFORM_DETAILS.find(
      (d) => d.matchName === s.name || (d.aliases ?? []).includes(s.name),
    )
    sites.push({
      categoryCode: code,
      name: s.name,
      url: s.href || detail?.officialUrl || '',
      href: detail ? `platform/${detail.slug}` : s.href || '',
      logo: s.logo,
      desc: s.desc,
      guide: s.guide ?? '',
      slug: detail?.slug ?? null,
      sort: j,
    })
  })
})

TOOL_CATS.filter((c) => c.key !== 'all').forEach((c, i) => {
  const code = `tool-${c.key}`
  categories.push({ code, name: c.name, kind: 'TOOL', sort: i })
  TOOLS.filter((t) => t.cat === c.key).forEach((t, j) => {
    sites.push({
      categoryCode: code,
      name: t.name,
      url: t.url,
      href: t.url,
      logo: t.logo,
      desc: t.desc,
      guide: '',
      slug: null,
      sort: j,
    })
  })
})

const out = path.join(__dirname, '../prisma/seed-data.json')
writeFileSync(out, JSON.stringify({ categories, sites }, null, 2) + '\n')
const withDetail = sites.filter((s) => s.slug).length
const platformEmptyUrl = sites.filter((s) => s.categoryCode.startsWith('platform-') && !s.url).length
console.log(`exported categories=${categories.length} sites=${sites.length} withDetail=${withDetail} platformWithoutExternalUrl=${platformEmptyUrl} -> ${out}`)
