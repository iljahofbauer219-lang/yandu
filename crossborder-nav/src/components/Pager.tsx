export function Pager({ page, pageSize, total, loading, onChange }: { page: number; pageSize: number; total: number; loading?: boolean; onChange: (p: number) => void }) {
  if (total <= 0) return null
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const cur = Math.min(page, pages)
  const start = Math.max(1, Math.min(cur - 2, pages - 4))
  const nums = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i)
  return (
    <div className="yd-pager" aria-busy={loading || undefined}>
      <span className="yd-muted">第 {cur} / {pages} 页（每页 {pageSize} 条）</span>
      <div className="yd-pager-btns">
        <button type="button" className="yd-btn yd-btn--soft" disabled={loading || cur <= 1} onClick={() => onChange(cur - 1)}>上一页</button>
        {nums.map((n) => (
          <button
            key={n}
            type="button"
            className={`yd-btn yd-btn--soft yd-pager-page${n === cur ? ' is-current-page' : ''}`}
            aria-current={n === cur ? 'page' : undefined}
            disabled={loading || n === cur}
            onClick={() => onChange(n)}
          >
            {n}
          </button>
        ))}
        <button type="button" className="yd-btn yd-btn--soft" disabled={loading || cur >= pages} onClick={() => onChange(cur + 1)}>下一页</button>
      </div>
    </div>
  )
}
