import type { FormEvent } from 'react'

interface Props {
  value: string
  onChange: (v: string) => void
  hotSearch: string[]
}

function SearchIcon() {
  return (
    <svg className="yd-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </svg>
  )
}

export function SearchBar({ value, onChange, hotSearch }: Props) {
  // 搜索跳转 amz123 站内搜索（保持 1:1 体验）
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!value.trim()) return
    const url = `https://www.amz123.com/search?keyword=${encodeURIComponent(value.trim())}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <>
      <form id="search" className="yd-search" role="search" onSubmit={handleSubmit}>
        <SearchIcon />
        <input
          id="search-input"
          name="q"
          type="text"
          placeholder="搜索跨境平台（亚马逊、TikTok、SHEIN…）"
          aria-label="搜索跨境平台"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {value && (
          <button type="button" className="yd-clear" aria-label="清空搜索" onClick={() => onChange('')}>
            ✕
          </button>
        )}
        <button type="submit" className="yd-search-go">搜索</button>
      </form>

      {hotSearch.length > 0 && (
        <div className="yd-hot">
          <span className="yd-hot-label">热门：</span>
          {hotSearch.map((w) => (
            <button key={w} type="button" className="yd-chip" onClick={() => onChange(w)}>
              {w}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
