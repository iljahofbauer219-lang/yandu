import type { Region } from '../data/_regions'
import { findDetailBySiteName } from '../data/_platformDetails'

interface Props {
  regions: Region[]
  query: string
  /** 已建详情页的平台 → 站内路由跳转；未建 → 不输出链接 */
  onOpenDetail: (slug: string) => void
  onClearQuery: () => void
}

export function ArrowUpRight() {
  return (
    <svg className="yd-card-go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 17L17 7" />
      <path d="M8 7h9v9" />
    </svg>
  )
}

export function PlatformGrid({ regions, query, onOpenDetail, onClearQuery }: Props) {
  if (regions.length === 0) {
    return (
      <div className="yd-empty">
        <p>没有找到与「<b>{query}</b>」相关的平台，换个关键词试试。</p>
        <button type="button" className="yd-btn yd-btn--soft" onClick={onClearQuery}>
          清空搜索
        </button>
      </div>
    )
  }

  return (
    <>
      {regions.map((region) => (
        <section
          key={region.title}
          id={`region-${region.title}`}
          className="yd-section"
        >
          <div className="yd-head">
            <h2>{region.title}</h2>
            <span className="yd-head-count">{region.sites.length} 个平台</span>
          </div>
          <ul className="yd-grid">
            {region.sites.map((s) => {
              const detail = findDetailBySiteName(s.name)
              return (
                <li key={s.name}>
                  <a
                    className="yd-card"
                    href={detail ? `platform/${detail.slug}` : s.href || undefined}
                    target={!detail && s.href ? '_blank' : undefined}
                    rel={!detail && s.href ? 'noopener noreferrer' : undefined}
                    title={s.desc || s.name}
                    onClick={detail
                      ? (e) => {
                          e.preventDefault()
                          onOpenDetail(detail.slug)
                        }
                      : undefined}
                  >
                    <span className="yd-logo">
                      {s.logo && (
                        <img
                          src={s.logo}
                          alt={s.name}
                          loading="lazy"
                          onError={(e) => {
                            // logo 加载失败 → 显示文字占位
                            const t = e.currentTarget
                            t.style.display = 'none'
                            const fb = t.parentElement?.querySelector('.yd-logo-fallback')
                            if (fb) (fb as HTMLElement).style.display = 'flex'
                          }}
                        />
                      )}
                      <span className="yd-logo-fallback" style={{ display: s.logo ? 'none' : 'flex' }}>
                        {s.name.slice(0, 2)}
                      </span>
                    </span>
                    <span className="yd-card-body">
                      <span className="yd-card-name">{s.name}</span>
                      {s.desc && (
                        <span className="yd-card-desc">{s.desc.trim()}</span>
                      )}
                    </span>
                    <ArrowUpRight />
                  </a>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
