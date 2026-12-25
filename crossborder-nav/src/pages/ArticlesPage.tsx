import { useEffect, useState } from 'react'
import { apiRequest, formatDate, type ArticleCategory, type ArticleDetail, type ArticleSummary } from '../api/client'
import { PageShell } from '../components/PageShell'

export const CATEGORY_META: Record<ArticleCategory, { label: string; title: string; subtitle: string }> = {
  LEARN: { label: '学习网', title: '学习网', subtitle: '跨境运营干货、实操教程与新手成长指南' },
  NEWS: { label: '最新跨境资讯', title: '最新跨境资讯', subtitle: '聚合行业动态、平台新政策与市场风向标' },
  MECHANISM: { label: '平台机制', title: '平台机制', subtitle: '拆解各平台算法、流量分配、考核与规则机制' },
}

interface ListProps {
  category: ArticleCategory
  base: string
  onBack: () => void
  onOpenTools: () => void
  onNavigate: (key: string) => void
  onOpenArticle: (id: string) => void
}

export function ArticlesPage({ category, base, onBack, onOpenTools, onNavigate, onOpenArticle }: ListProps) {
  const meta = CATEGORY_META[category]
  const [items, setItems] = useState<ArticleSummary[]>([])
  const [total, setTotal] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    const timer = window.setTimeout(() => {
      const qs = new URLSearchParams({ category, pageSize: '50', ...(keyword.trim() ? { keyword: keyword.trim() } : {}) })
      apiRequest<{ total: number; items: ArticleSummary[] }>(`/v1/public/articles?${qs}`, { auth: false })
        .then((d) => {
          if (!alive) return
          setItems(d.items)
          setTotal(d.total)
        })
        .catch(() => {
          if (!alive) return
          setItems([])
          setTotal(0)
        })
        .finally(() => { if (alive) setLoading(false) })
    }, 250)
    return () => { alive = false; window.clearTimeout(timer) }
  }, [category, keyword])

  return (
    <PageShell
      base={base}
      title={meta.title}
      subtitle={meta.subtitle}
      activeKey={category === 'LEARN' ? 'learn' : category === 'NEWS' ? 'news' : 'mechanism'}
      onBack={onBack}
      onOpenTools={onOpenTools}
      onNavigate={onNavigate}
    >
      <div className="yd-toolbar">
        <input
          className="yd-input yd-search-inline"
          placeholder={`搜索${meta.title}标题或摘要…`}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <span className="yd-muted">共 {total} 篇已发布内容</span>
      </div>

      {loading ? (
        <div className="yd-panel yd-muted">加载中…</div>
      ) : items.length === 0 ? (
        <div className="yd-panel yd-empty-box">
          <h3>暂无已发布内容</h3>
          <p className="yd-muted">管理员可在「后台管理 → 内容发布」中撰写并发布{meta.title}文章。</p>
        </div>
      ) : (
        <div className="yd-article-grid">
          {items.map((a) => (
            <article key={a.id} className="yd-panel yd-article-card">
              <div className="yd-article-meta">
                {a.isFeatured && <span className="yd-badge yd-badge--pending">精选</span>}
                <span>{formatDate(a.publishedAt || a.createdAt)}</span>
                {a.sourceName && <span>来源：{a.sourceName}</span>}
              </div>
              <h2 className="yd-article-title">
                <a href={`${base}article/${a.id}`} onClick={(e) => { e.preventDefault(); onOpenArticle(a.id) }}>{a.title}</a>
              </h2>
              <p className="yd-article-summary">{a.summary || '点击查看全文详情。'}</p>
              {a.tags.length > 0 && (
                <div className="yd-tags">
                  {a.tags.map((t) => <span key={t} className="yd-tag">{t}</span>)}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </PageShell>
  )
}

export function ArticleDetailPage({ id, base, onBack, onOpenTools, onNavigate }: {
  id: string
  base: string
  onBack: () => void
  onOpenTools: () => void
  onNavigate: (key: string) => void
}) {
  const [article, setArticle] = useState<ArticleDetail | null>(null)
  const [error, setError] = useState('')
  const [listKey, setListKey] = useState<string>('learn')

  useEffect(() => {
    let alive = true
    apiRequest<{ article: ArticleDetail }>(`/v1/public/articles/${id}`, { auth: false })
      .then((d) => {
        if (!alive) return
        setArticle(d.article)
        setListKey(d.article.category === 'LEARN' ? 'learn' : d.article.category === 'NEWS' ? 'news' : 'mechanism')
      })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : '文章加载失败') })
    return () => { alive = false }
  }, [id])

  return (
    <PageShell
      base={base}
      title={article?.title || '文章详情'}
      subtitle={article ? `${CATEGORY_META[article.category].label} · 发布于 ${formatDate(article.publishedAt || article.createdAt)}` : '正在加载文章内容'}
      activeKey={listKey}
      crumb="文章详情"
      onBack={onBack}
      onOpenTools={onOpenTools}
      onNavigate={onNavigate}
    >
      {error ? (
        <div className="yd-panel yd-empty-box">
          <p>{error}</p>
          <button type="button" className="yd-btn yd-btn--soft" onClick={() => onNavigate(listKey)}>返回列表</button>
        </div>
      ) : article ? (
        <div className="yd-panel yd-article-detail">
          <div className="yd-article-actions">
            <button type="button" className="yd-link-btn" onClick={() => onNavigate(listKey)}>← 返回{CATEGORY_META[article.category].label}</button>
            {article.sourceUrl && (
              <a className="yd-link" href={article.sourceUrl} target="_blank" rel="noopener noreferrer">查看原文来源 ↗</a>
            )}
          </div>
          {article.summary && <p className="yd-article-lead">{article.summary}</p>}
          <div className="yd-rich-text" dangerouslySetInnerHTML={{ __html: article.contentHtml }} />
          {article.tags.length > 0 && (
            <div className="yd-tags" style={{ marginTop: 24 }}>
              {article.tags.map((t) => <span key={t} className="yd-tag">{t}</span>)}
            </div>
          )}
        </div>
      ) : (
        <div className="yd-panel yd-muted">加载中…</div>
      )}
    </PageShell>
  )
}
