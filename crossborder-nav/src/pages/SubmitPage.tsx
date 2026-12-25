import { useCallback, useEffect, useState } from 'react'
import { apiRequest, formatDate, type MySubmission } from '../api/client'
import { usePublicNav } from '../api/usePublicNav'
import { useAuth } from '../auth/AuthContext'
import { PageShell } from '../components/PageShell'

interface Props {
  base: string
  onBack: () => void
  onOpenTools: () => void
  onNavigate: (key: string) => void
}

const STATUS_LABEL: Record<string, { text: string; cls: string }> = {
  PENDING: { text: '待审核', cls: 'yd-badge--pending' },
  APPROVED: { text: '已通过', cls: 'yd-badge--ok' },
  REJECTED: { text: '已驳回', cls: 'yd-badge--bad' },
}

export function SubmitPage({ base, onBack, onOpenTools, onNavigate }: Props) {
  const { user, loading: authLoading } = useAuth()
  const dbCats = usePublicNav()
  const [categoryId, setCategoryId] = useState('')
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [desc, setDesc] = useState('')
  const [logo, setLogo] = useState('')
  const [guide, setGuide] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [mine, setMine] = useState<MySubmission[]>([])

  const categories = dbCats

  const loadMine = useCallback(async () => {
    if (!user) { setMine([]); return }
    try {
      const d = await apiRequest<{ submissions: MySubmission[] }>('/v1/submissions/mine')
      setMine(d.submissions)
    } catch {
      setMine([])
    }
  }, [user])

  useEffect(() => {
    void loadMine()
  }, [loadMine])

  useEffect(() => {
    if (!categoryId && categories.length > 0) setCategoryId(categories[0].id)
  }, [categories, categoryId])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setNotice('')
    if (!categoryId) { setError('请选择所属分栏'); return }
    if (!name.trim()) { setError('请填写网站名称'); return }
    if (!/^https?:\/\//i.test(url.trim())) { setError('网址须以 http:// 或 https:// 开头'); return }
    setBusy(true)
    try {
      await apiRequest('/v1/submissions', {
        method: 'POST',
        body: { categoryId, name: name.trim(), url: url.trim(), desc: desc.trim(), logo: logo.trim(), guide: guide.trim() },
      })
      setNotice('投稿已提交，已进入管理员审核队列；审核通过后自动公开展示。')
      setName('')
      setUrl('')
      setDesc('')
      setLogo('')
      setGuide('')
      await loadMine()
    } catch (err) {
      setError(err instanceof Error ? err.message : '提交失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageShell
      base={base}
      title="网址投稿"
      subtitle="分享优质跨境网址，审核通过后公开展示给所有访客"
      activeKey="submit"
      onBack={onBack}
      onOpenTools={onOpenTools}
      onNavigate={onNavigate}
    >
      {!user ? (
        <div className="yd-panel yd-login-gate">
          {!authLoading && (
            <>
              <h3>登录后即可提交网址</h3>
              <p className="yd-muted">使用手机号登录或短信注册，投稿记录与审核进度可随时在「我的投稿」中查看。</p>
              <button type="button" className="yd-btn yd-btn--solid" onClick={() => onNavigate('login')}>前往登录 / 注册</button>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="yd-panel">
            <h2 className="yd-panel-title">提交新网址</h2>
            {error && <div className="yd-alert yd-alert--error">{error}</div>}
            {notice && <div className="yd-alert yd-alert--ok">{notice}</div>}
            <form className="yd-form-grid" onSubmit={submit}>
              <label className="yd-field">
                <span>所属分栏 *</span>
                <select className="yd-input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.kind === 'TOOL' ? '【工具】' : ''}{c.name}</option>
                  ))}
                </select>
              </label>
              <label className="yd-field">
                <span>网站名称 *</span>
                <input className="yd-input" maxLength={80} placeholder="如：某跨境工具站" value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="yd-field yd-span-2">
                <span>网站地址 *（须 http:// 或 https:// 开头）</span>
                <input className="yd-input" placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} />
              </label>
              <label className="yd-field yd-span-2">
                <span>一句话简介</span>
                <input className="yd-input" maxLength={500} placeholder="简要说明这个网站能解决什么问题" value={desc} onChange={(e) => setDesc(e.target.value)} />
              </label>
              <label className="yd-field">
                <span>Logo 地址（选填）</span>
                <input className="yd-input" placeholder="https://…/logo.png，可留空" value={logo} onChange={(e) => setLogo(e.target.value)} />
              </label>
              <label className="yd-field">
                <span>使用说明（选填）</span>
                <input className="yd-input" maxLength={2000} placeholder="补充备注说明" value={guide} onChange={(e) => setGuide(e.target.value)} />
              </label>
              <div className="yd-span-2">
                <button type="submit" className="yd-btn yd-btn--solid" disabled={busy}>{busy ? '提交中…' : '提交审核'}</button>
              </div>
            </form>
          </div>

          <div className="yd-panel">
            <div className="yd-head" style={{ marginBottom: 12 }}>
              <h2 className="yd-panel-title" style={{ margin: 0 }}>我的投稿</h2>
              <button type="button" className="yd-link-btn" onClick={loadMine}>刷新</button>
            </div>
            {mine.length === 0 ? (
              <p className="yd-muted">还没有投稿记录，提交第一个网址吧。</p>
            ) : (
              <div className="yd-table-wrap">
                <table className="yd-table">
                  <thead>
                    <tr><th>名称 / 网址</th><th>分栏</th><th>状态</th><th>审核意见</th><th>提交时间</th></tr>
                  </thead>
                  <tbody>
                    {mine.map((m) => {
                      const st = STATUS_LABEL[m.status] || { text: m.status, cls: '' }
                      return (
                        <tr key={m.id}>
                          <td>
                            <div className="yd-strong">{m.name}</div>
                            <a className="yd-link" href={m.url} target="_blank" rel="noopener noreferrer">{m.url}</a>
                          </td>
                          <td>{m.category?.name || '-'}</td>
                          <td><span className={`yd-badge ${st.cls}`}>{st.text}</span></td>
                          <td>{m.reviewNote || '-'}</td>
                          <td className="yd-nowrap">{formatDate(m.createdAt)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </PageShell>
  )
}
