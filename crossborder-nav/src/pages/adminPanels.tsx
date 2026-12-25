import { useCallback, useEffect, useRef, useState } from 'react'
import { apiRequest, formatDate, formatYuan, type OrderItem, type PlanItem } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { usePublicNav } from '../api/usePublicNav'
import { Pager } from '../components/Pager'

interface RoleLite { id: string; code: string; name: string }
interface RoleFull extends RoleLite { description: string | null; isSystem: boolean; userCount: number; permissions: string[] }
interface PermItem { code: string; name: string; groupName?: string }

function Msg({ error, notice }: { error: string; notice: string }) {
  return (
    <>
      {error && <div className="yd-alert yd-alert--error">{error}</div>}
      {notice && <div className="yd-alert yd-alert--ok">{notice}</div>}
    </>
  )
}

/* ================= 用户管理 ================= */
interface AdminUserRow {
  id: string
  phone: string
  nickname: string | null
  status: 'ACTIVE' | 'DISABLED'
  createdAt: string
  lastLoginAt: string | null
  roles: RoleLite[]
}

export function UsersPanel() {
  const { user: me, refresh, logout } = useAuth()
  const canManageSuper = !!me?.roles.includes('SUPER_ADMIN')
  const [rows, setRows] = useState<AdminUserRow[]>([])
  const [total, setTotal] = useState(0)
  const [roles, setRoles] = useState<RoleFull[]>([])
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 20
  const queryKey = `${page}|${keyword}|${status}`
  const [loadedKey, setLoadedKey] = useState('')
  const loading = loadedKey !== queryKey
  const reqIdRef = useRef(0)
  const [editRoles, setEditRoles] = useState<Record<string, string[]>>({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({ phone: '', password: '', nickname: '', roleIds: [] as string[] })
  const [createBusy, setCreateBusy] = useState(false)
  const [resetTarget, setResetTarget] = useState<AdminUserRow | null>(null)
  const [resetPassword, setResetPassword] = useState('')
  const [resetConfirm, setResetConfirm] = useState('')
  const [resetError, setResetError] = useState('')
  const [resetBusy, setResetBusy] = useState(false)

  const closeReset = () => {
    if (resetBusy) return
    setResetTarget(null)
    setResetPassword('')
    setResetConfirm('')
    setResetError('')
  }

  useEffect(() => {
    if (!resetTarget) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeReset() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetTarget, resetBusy])

  useEffect(() => {
    const t = window.setTimeout(() => {
      const next = keywordInput.trim()
      if (next === keyword) return
      setKeyword(next)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(t)
  }, [keywordInput, keyword])

  const load = useCallback(async () => {
    const reqId = ++reqIdRef.current
    const key = queryKey
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        ...(keyword ? { keyword } : {}),
        ...(status ? { status } : {}),
      })
      const d = await apiRequest<{ total: number; users: AdminUserRow[] }>(`/v1/admin/users?${qs}`)
      if (reqId !== reqIdRef.current) return
      setRows(d.users)
      setTotal(d.total)
      setEditRoles(Object.fromEntries(d.users.map((u) => [u.id, u.roles.map((r) => r.id)])))
      setLoadedKey(key)
    } catch (e) {
      if (reqId === reqIdRef.current) {
        setError(e instanceof Error ? e.message : '加载用户失败')
        setLoadedKey(key)
      }
    }
  }, [page, keyword, status, queryKey])

  useEffect(() => { void load() }, [load])
  useEffect(() => {
    apiRequest<{ roles: RoleFull[] }>('/v1/admin/roles').then((d) => setRoles(d.roles)).catch(() => setRoles([]))
  }, [])

  const toggleStatus = async (u: AdminUserRow) => {
    setError(''); setNotice('')
    try {
      await apiRequest(`/v1/admin/users/${u.id}/status`, {
        method: 'PATCH',
        body: { status: u.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' },
      })
      setNotice(`已${u.status === 'ACTIVE' ? '停用' : '启用'} ${u.phone}`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : '操作失败')
    }
  }

  const saveRoles = async (u: AdminUserRow) => {
    setError(''); setNotice('')
    try {
      await apiRequest(`/v1/admin/users/${u.id}/roles`, { method: 'PUT', body: { roleIds: editRoles[u.id] || [] } })
      if (u.id === me?.id) {
        await refresh()
        setNotice('已更新本人角色（旧登录凭证已按安全策略失效，请重新登录）')
      } else {
        setNotice(`已更新 ${u.phone} 的角色权限`)
      }
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存角色失败')
    }
  }

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setNotice('')
    const phone = createForm.phone.trim()
    if (!/^1\d{10}$/.test(phone)) {
      setError('请输入 11 位大陆手机号（1 开头）')
      return
    }
    if (createForm.password.length < 8 || createForm.password.length > 72) {
      setError('初始密码长度须为 8–72 位')
      return
    }
    setCreateBusy(true)
    try {
      await apiRequest('/v1/admin/users', {
        method: 'POST',
        body: {
          phone,
          password: createForm.password,
          nickname: createForm.nickname.trim(),
          ...(createForm.roleIds.length > 0 ? { roleIds: createForm.roleIds } : {}),
        },
      })
      setCreateForm({ phone: '', password: '', nickname: '', roleIds: [] })
      setCreateOpen(false)
      setNotice(`已手工开通账号 ${phone}（无需短信验证），请将初始密码线下告知本人`)
      const needResetQuery = page !== 1 || keyword !== '' || status !== ''
      setKeywordInput(''); setKeyword(''); setStatus(''); setPage(1)
      if (!needResetQuery) await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : '开通账号失败')
    } finally {
      setCreateBusy(false)
    }
  }

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resetTarget) return
    setResetError('')
    if (resetPassword.length < 8 || resetPassword.length > 72) {
      setResetError('新密码长度须为 8–72 位')
      return
    }
    if (resetPassword !== resetConfirm) {
      setResetError('两次输入的新密码不一致')
      return
    }
    setResetBusy(true)
    try {
      await apiRequest(`/v1/admin/users/${resetTarget.id}/reset-password`, {
        method: 'POST',
        body: { newPassword: resetPassword },
      })
      const targetPhone = resetTarget.phone
      const isSelf = resetTarget.id === me?.id
      setResetTarget(null)
      setResetPassword('')
      setResetConfirm('')
      setNotice(`已重置 ${targetPhone} 的登录密码，该账号所有旧登录状态已失效`)
      if (isSelf) logout()
    } catch (err) {
      setResetError(err instanceof Error ? err.message : '重置密码失败')
    } finally {
      setResetBusy(false)
    }
  }

  return (
    <div>
      <Msg error={error} notice={notice} />
      <div className="yd-toolbar">
        <input className="yd-input yd-search-inline" placeholder="搜索手机号 / 昵称" value={keywordInput} onChange={(e) => setKeywordInput(e.target.value)} />
        <select className="yd-input yd-select-sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
          <option value="">全部状态</option><option value="ACTIVE">正常</option><option value="DISABLED">已停用</option>
        </select>
        <button type="button" className="yd-btn yd-btn--soft" onClick={() => { setKeyword(keywordInput.trim()); setPage(1) }}>查询</button>
        <button type="button" className="yd-btn yd-btn--solid" onClick={() => { setCreateOpen(!createOpen); setError(''); setNotice('') }}>
          {createOpen ? '收起开通表单' : '手工开通账号'}
        </button>
        <span className="yd-muted">共 {total} 人</span>
      </div>
      {createOpen && (
        <div className="yd-panel yd-create-user-panel">
          <h3 className="yd-panel-title">手工开通账号（无需短信验证）</h3>
          <p className="yd-muted yd-small">适用于短信通道未配置或线下协助开号；初始密码请线下告知用户本人，不勾选角色时默认普通用户。</p>
          <form className="yd-form" onSubmit={submitCreate}>
            <div className="yd-form-grid">
              <label className="yd-field">
                <span>手机号</span>
                <input className="yd-input" value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} placeholder="11 位大陆手机号" required maxLength={11} />
              </label>
              <label className="yd-field">
                <span>初始密码</span>
                <input className="yd-input" type="password" autoComplete="new-password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} placeholder="8–72 位初始密码" required minLength={8} maxLength={72} />
              </label>
              <label className="yd-field">
                <span>昵称（选填）</span>
                <input className="yd-input" value={createForm.nickname} onChange={(e) => setCreateForm({ ...createForm, nickname: e.target.value })} placeholder="默认「用户+手机号后4位」" maxLength={30} />
              </label>
            </div>
            {roles.length > 0 && (
              <div className="yd-field">
                <span>分配角色（可选）</span>
                <div className="yd-check-group">
                  {roles.map((r) => {
                    const lockSuper = r.code === 'SUPER_ADMIN' && !canManageSuper
                    return (
                      <label key={r.id} className="yd-check" title={lockSuper ? '仅超级管理员可授予超级管理员角色' : undefined}>
                        <input
                          type="checkbox"
                          disabled={lockSuper}
                          checked={createForm.roleIds.includes(r.id)}
                          onChange={(e) => {
                            const cur = new Set(createForm.roleIds)
                            if (e.target.checked) cur.add(r.id); else cur.delete(r.id)
                            setCreateForm({ ...createForm, roleIds: Array.from(cur) })
                          }}
                        />
                        {r.name}
                      </label>
                    )
                  })}
                </div>
              </div>
            )}
            <div className="yd-actions-row">
              <button type="submit" className="yd-btn yd-btn--solid" disabled={createBusy}>{createBusy ? '开通中…' : '确认开通'}</button>
              <button type="button" className="yd-btn yd-btn--soft" disabled={createBusy} onClick={() => setCreateOpen(false)}>取消</button>
            </div>
          </form>
        </div>
      )}
      <div className="yd-table-wrap">
        <table className="yd-table">
          <thead><tr><th>手机号 / 昵称</th><th>角色分配</th><th>状态</th><th>注册时间</th><th>操作</th></tr></thead>
          <tbody>
            {rows.map((u) => {
              const lockSuperRow = u.roles.some((r) => r.code === 'SUPER_ADMIN') && !canManageSuper
              const superTip = '仅超级管理员可管理超级管理员账号'
              return (
                <tr key={u.id}>
                  <td>
                    <div className="yd-strong">{u.phone}{u.id === me?.id ? '（本人）' : ''}</div>
                    <div className="yd-muted yd-small">{u.nickname || '-'}</div>
                  </td>
                  <td>
                    <div className="yd-check-group">
                      {roles.map((r) => {
                        const lockRole = lockSuperRow || (r.code === 'SUPER_ADMIN' && !canManageSuper)
                        return (
                          <label key={r.id} className="yd-check" title={lockRole ? (lockSuperRow ? superTip : '仅超级管理员可授予超级管理员角色') : undefined}>
                            <input
                              type="checkbox"
                              disabled={lockRole}
                              checked={(editRoles[u.id] || []).includes(r.id)}
                              onChange={(e) => {
                                const cur = new Set(editRoles[u.id] || [])
                                if (e.target.checked) cur.add(r.id); else cur.delete(r.id)
                                setEditRoles({ ...editRoles, [u.id]: Array.from(cur) })
                              }}
                            />
                            {r.name}
                          </label>
                        )
                      })}
                    </div>
                    <button type="button" className="yd-link-btn" disabled={lockSuperRow} title={lockSuperRow ? superTip : undefined} onClick={() => saveRoles(u)}>保存角色</button>
                  </td>
                  <td><span className={`yd-badge ${u.status === 'ACTIVE' ? 'yd-badge--ok' : 'yd-badge--bad'}`}>{u.status === 'ACTIVE' ? '正常' : '停用'}</span></td>
                  <td className="yd-nowrap">{formatDate(u.createdAt)}</td>
                  <td>
                    <button type="button" className="yd-link-btn" disabled={lockSuperRow} title={lockSuperRow ? superTip : undefined} onClick={() => { setResetTarget(u); setResetPassword(''); setResetConfirm(''); setResetError('') }}>重置密码</button>
                    <button type="button" className="yd-link-btn" disabled={lockSuperRow} title={lockSuperRow ? superTip : undefined} onClick={() => toggleStatus(u)}>{u.status === 'ACTIVE' ? '停用' : '启用'}</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <Pager page={page} pageSize={pageSize} total={total} loading={loading} onChange={setPage} />
      {resetTarget && (
        <div className="yd-modal-mask" onClick={closeReset}>
          <div className="yd-modal-card" role="dialog" aria-modal="true" aria-labelledby="yd-rp-title" onClick={(e) => e.stopPropagation()}>
            <div className="yd-modal-head">
              <h3 className="yd-modal-title" id="yd-rp-title">重置密码：{resetTarget.phone}</h3>
              <button type="button" className="yd-modal-close" aria-label="关闭" onClick={closeReset}>×</button>
            </div>
            <p className="yd-modal-tip">无需短信验证码。重置后该用户所有已登录会话立即失效，请将新密码线下告知本人。</p>
            {resetError && <div className="yd-alert yd-alert--error" role="alert">{resetError}</div>}
            <form className="yd-form" onSubmit={submitReset}>
              <label className="yd-field">
                <span>新密码（8–72 位）</span>
                <input className="yd-input" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} placeholder="输入新密码" />
              </label>
              <label className="yd-field">
                <span>确认新密码</span>
                <input className="yd-input" type="password" autoComplete="new-password" required value={resetConfirm} onChange={(e) => setResetConfirm(e.target.value)} placeholder="再次输入新密码" />
              </label>
              <div className="yd-actions-row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="yd-btn yd-btn--soft" onClick={closeReset} disabled={resetBusy}>取消</button>
                <button type="submit" className="yd-btn yd-btn--solid" disabled={resetBusy}>{resetBusy ? '提交中…' : '确认重置'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

/* ================= 角色权限管理 ================= */
export function RolesPanel() {
  const { refresh } = useAuth()
  const [roles, setRoles] = useState<RoleFull[]>([])
  const [perms, setPerms] = useState<PermItem[]>([])
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [newPerms, setNewPerms] = useState<string[]>([])
  const [draft, setDraft] = useState<Record<string, string[]>>({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    try {
      const [r, p] = await Promise.all([
        apiRequest<{ roles: RoleFull[] }>('/v1/admin/roles'),
        apiRequest<{ catalog: PermItem[]; permissions: PermItem[] }>('/v1/admin/permissions'),
      ])
      setRoles(r.roles)
      setPerms(p.catalog)
      setDraft(Object.fromEntries(r.roles.map((x) => [x.id, x.permissions])))
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载角色失败')
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const createRole = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setNotice('')
    try {
      await apiRequest('/v1/admin/roles', { method: 'POST', body: { code, name, description: desc, permissionCodes: newPerms } })
      setCode(''); setName(''); setDesc(''); setNewPerms([])
      setNotice('角色已创建')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建失败')
    }
  }

  const updateRole = async (r: RoleFull) => {
    setError(''); setNotice('')
    try {
      await apiRequest(`/v1/admin/roles/${r.id}`, {
        method: 'PUT',
        body: r.code === 'SUPER_ADMIN' ? { name: r.name, description: r.description || '' } : { name: r.name, description: r.description || '', permissionCodes: draft[r.id] || [] },
      })
      await refresh()
      setNotice(`已保存「${r.name}」权限；如修改了本人所在角色，旧登录态会自动失效`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败')
    }
  }

  const removeRole = async (r: RoleFull) => {
    setError(''); setNotice('')
    try {
      await apiRequest(`/v1/admin/roles/${r.id}`, { method: 'DELETE' })
      setNotice(`已删除角色「${r.name}」`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败')
    }
  }

  const toggleIn = (list: string[], code: string) => (list.includes(code) ? list.filter((c) => c !== code) : [...list, code])

  return (
    <div>
      <Msg error={error} notice={notice} />
      <div className="yd-subcards">
        {roles.map((r) => (
          <div key={r.id} className="yd-panel">
            <div className="yd-head" style={{ marginBottom: 8 }}>
              <h3 className="yd-panel-title" style={{ margin: 0 }}>{r.name} <span className="yd-muted yd-small">({r.code} · {r.userCount} 人)</span></h3>
              <div>
                <button type="button" className="yd-link-btn" onClick={() => updateRole(r)}>保存修改</button>
                {!r.isSystem && <button type="button" className="yd-link-btn yd-danger" onClick={() => removeRole(r)}>删除</button>}
              </div>
            </div>
            <div className="yd-check-group">
              {perms.map((p) => (
                <label key={p.code} className="yd-check">
                  <input
                    type="checkbox"
                    disabled={r.code === 'SUPER_ADMIN'}
                    checked={r.code === 'SUPER_ADMIN' || (draft[r.id] || []).includes(p.code)}
                    onChange={() => setDraft({ ...draft, [r.id]: toggleIn(draft[r.id] || [], p.code) })}
                  />
                  {p.name}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="yd-panel">
        <h3 className="yd-panel-title">新建自定义角色</h3>
        <form className="yd-form-grid" onSubmit={createRole}>
          <label className="yd-field"><span>角色编码（大写字母开头，如 EDITOR）</span><input className="yd-input" required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="EDITOR" /></label>
          <label className="yd-field"><span>角色名称</span><input className="yd-input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="内容编辑" /></label>
          <label className="yd-field yd-span-2"><span>描述（选填）</span><input className="yd-input" value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
          <div className="yd-span-2 yd-check-group">
            {perms.map((p) => (
              <label key={p.code} className="yd-check">
                <input type="checkbox" checked={newPerms.includes(p.code)} onChange={() => setNewPerms(toggleIn(newPerms, p.code))} />
                {p.name}
              </label>
            ))}
          </div>
          <div className="yd-span-2"><button type="submit" className="yd-btn yd-btn--solid">创建角色</button></div>
        </form>
      </div>
    </div>
  )
}

/* ================= 分栏管理 ================= */
interface AdminCat { id: string; code: string; name: string; kind: 'PLATFORM' | 'TOOL'; sort: number; enabled: boolean; siteCount: number }

export function CategoriesPanel() {
  const [rows, setRows] = useState<AdminCat[]>([])
  const [name, setName] = useState('')
  const [kind, setKind] = useState<'PLATFORM' | 'TOOL'>('PLATFORM')
  const [sort, setSort] = useState(100)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    try {
      const d = await apiRequest<{ categories: AdminCat[] }>('/v1/admin/categories')
      setRows(d.categories)
    } catch (e) { setError(e instanceof Error ? e.message : '加载分栏失败') }
  }, [])

  useEffect(() => { void load() }, [load])

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setNotice('')
    try {
      await apiRequest('/v1/admin/categories', { method: 'POST', body: { kind, name: name.trim(), sort, enabled: true } })
      setName('')
      setNotice('分栏已添加（首页/工具页自动合并展示）')
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : '添加失败') }
  }

  const patch = async (c: AdminCat, body: Record<string, unknown>) => {
    setError(''); setNotice('')
    try {
      await apiRequest(`/v1/admin/categories/${c.id}`, { method: 'PATCH', body })
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : '修改失败') }
  }

  const remove = async (c: AdminCat) => {
    setError(''); setNotice('')
    try {
      await apiRequest(`/v1/admin/categories/${c.id}`, { method: 'DELETE' })
      setNotice(`已删除空分栏「${c.name}」`)
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : '删除失败') }
  }

  return (
    <div>
      <Msg error={error} notice={notice} />
      <div className="yd-panel">
        <h3 className="yd-panel-title">手工新增分栏</h3>
        <form className="yd-inline-form" onSubmit={create}>
          <select className="yd-input yd-select-sm" value={kind} onChange={(e) => setKind(e.target.value as 'PLATFORM' | 'TOOL')}>
            <option value="PLATFORM">平台分栏（首页）</option><option value="TOOL">工具分栏（跨境工具页）</option>
          </select>
          <input className="yd-input yd-search-inline" placeholder="分栏名称，如：中东新兴市场" required value={name} onChange={(e) => setName(e.target.value)} />
          <input className="yd-input yd-sort-input" type="number" min={0} title="排序值（越小越靠前）" value={sort} onChange={(e) => setSort(Number(e.target.value))} />
          <button type="submit" className="yd-btn yd-btn--solid">添加分栏</button>
        </form>
      </div>
      <div className="yd-table-wrap">
        <table className="yd-table">
          <thead><tr><th>分栏名称</th><th>类型 / 编码</th><th>网址数</th><th>排序</th><th>启用状态</th><th>操作</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td>
                  <input
                    className="yd-input yd-inline-edit"
                    defaultValue={c.name}
                    aria-label={`分栏名称-${c.id}`}
                    onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== c.name) void patch(c, { name: v }) }}
                  />
                </td>
                <td><span className="yd-badge">{c.kind === 'PLATFORM' ? '平台' : '工具'}</span> <span className="yd-muted yd-small">{c.code}</span></td>
                <td>{c.siteCount}</td>
                <td>
                  <input
                    type="number"
                    className="yd-input yd-sort-input"
                    defaultValue={c.sort}
                    onBlur={(e) => { const v = Number(e.target.value); if (Number.isInteger(v) && v >= 0 && v !== c.sort) void patch(c, { sort: v }) }}
                  />
                </td>
                <td><span className={`yd-badge ${c.enabled ? 'yd-badge--ok' : ''}`}>{c.enabled ? '启用中' : '已停用'}</span></td>
                <td className="yd-nowrap">
                  <button type="button" className="yd-link-btn" onClick={() => patch(c, { enabled: !c.enabled })}>{c.enabled ? '停用' : '启用'}</button>
                  <button type="button" className="yd-link-btn yd-danger" onClick={() => remove(c)}>删除</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ================= 网址管理 ================= */
interface AdminSiteRow {
  id: string
  categoryId: string
  name: string
  url: string
  desc: string
  logo: string
  sort: number
  status: string
  origin: string
  category: { id: string; name: string }
}

export function SitesPanel() {
  const { hasPermission } = useAuth()
  const pubCats = usePublicNav()
  const [cats, setCats] = useState<{ id: string; name: string; kind: string }[]>([])
  const [rows, setRows] = useState<AdminSiteRow[]>([])
  const [total, setTotal] = useState(0)
  const [filterCat, setFilterCat] = useState('')
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 20
  const queryKey = `${page}|${filterCat}|${keyword}`
  const [loadedKey, setLoadedKey] = useState('')
  const loading = loadedKey !== queryKey
  const reqIdRef = useRef(0)
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState({ categoryId: '', name: '', url: '', desc: '', logo: '', sort: 0 })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (hasPermission('category:manage')) {
      apiRequest<{ categories: { id: string; name: string; kind: string }[] }>('/v1/admin/categories')
        .then((d) => setCats(d.categories)).catch(() => setCats(pubCats))
    } else {
      setCats(pubCats)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pubCats.length, hasPermission])

  useEffect(() => {
    const t = window.setTimeout(() => {
      const next = keywordInput.trim()
      if (next === keyword) return
      setKeyword(next)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(t)
  }, [keywordInput, keyword])

  const load = useCallback(async () => {
    const reqId = ++reqIdRef.current
    const key = queryKey
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        ...(filterCat ? { categoryId: filterCat } : {}),
        ...(keyword ? { keyword } : {}),
      })
      const d = await apiRequest<{ total: number; sites: AdminSiteRow[] }>(`/v1/admin/sites?${qs}`)
      if (reqId !== reqIdRef.current) return
      setRows(d.sites)
      setTotal(d.total)
      setLoadedKey(key)
    } catch (e) {
      if (reqId === reqIdRef.current) {
        setError(e instanceof Error ? e.message : '加载网址失败')
        setLoadedKey(key)
      }
    }
  }, [page, filterCat, keyword, queryKey])

  useEffect(() => { void load() }, [load])
  useEffect(() => { if (!form.categoryId && cats.length > 0) setForm((f) => ({ ...f, categoryId: cats[0].id })) }, [cats, form.categoryId])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setNotice('')
    try {
      const body = { ...form, sort: Number(form.sort) || 0 }
      if (editingId) {
        await apiRequest(`/v1/admin/sites/${editingId}`, { method: 'PATCH', body })
        setNotice('网址已更新')
      } else {
        await apiRequest('/v1/admin/sites', { method: 'POST', body })
        setNotice('网址已手工添加并直接上架展示（无需 AI 生成）')
      }
      setEditingId('')
      setForm((f) => ({ ...f, name: '', url: '', desc: '', logo: '', sort: 0 }))
      if (!editingId && page !== 1) setPage(1)
      else await load()
    } catch (e) { setError(e instanceof Error ? e.message : '保存失败') }
  }

  const remove = async (s: AdminSiteRow) => {
    setError(''); setNotice('')
    try {
      await apiRequest(`/v1/admin/sites/${s.id}`, { method: 'DELETE' })
      setNotice(`已删除「${s.name}」`)
      if (rows.length === 1 && page > 1) setPage(page - 1)
      else await load()
    } catch (e) { setError(e instanceof Error ? e.message : '删除失败') }
  }

  return (
    <div>
      <Msg error={error} notice={notice} />
      <div className="yd-panel">
        <h3 className="yd-panel-title">{editingId ? '编辑网址' : '手工添加网址（直接上架，不走 AI 生成）'}</h3>
        <form className="yd-form-grid" onSubmit={save}>
          <label className="yd-field">
            <span>所属分栏 *</span>
            <select className="yd-input" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.kind === 'TOOL' ? '【工具】' : ''}{c.name}</option>)}
            </select>
          </label>
          <label className="yd-field"><span>名称 *</span><input className="yd-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="yd-field yd-span-2"><span>网址（http/https）*</span><input className="yd-input" required placeholder="https://" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></label>
          <label className="yd-field yd-span-2"><span>简介</span><input className="yd-input" value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} /></label>
          <label className="yd-field"><span>Logo（http(s) 或 ./logos/…，选填）</span><input className="yd-input" value={form.logo} onChange={(e) => setForm({ ...form, logo: e.target.value })} /></label>
          <label className="yd-field"><span>排序</span><input className="yd-input" type="number" min={0} value={form.sort} onChange={(e) => setForm({ ...form, sort: Number(e.target.value) })} /></label>
          <div className="yd-span-2 yd-actions-row">
            <button type="submit" className="yd-btn yd-btn--solid">{editingId ? '保存修改' : '添加网址'}</button>
            {editingId && <button type="button" className="yd-btn yd-btn--soft" onClick={() => { setEditingId(''); setForm((f) => ({ ...f, name: '', url: '', desc: '', logo: '', sort: 0 })) }}>取消编辑</button>}
          </div>
        </form>
      </div>

      <div className="yd-toolbar">
        <select className="yd-input yd-select-sm" value={filterCat} onChange={(e) => { setFilterCat(e.target.value); setPage(1) }}>
          <option value="">全部分栏</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input className="yd-input yd-search-inline" placeholder="按名称搜索" value={keywordInput} onChange={(e) => setKeywordInput(e.target.value)} />
        <span className="yd-muted">共 {total} 条</span>
      </div>
      <div className="yd-table-wrap">
        <table className="yd-table">
          <thead><tr><th>名称</th><th>网址</th><th>分栏</th><th>来源 / 状态</th><th>操作</th></tr></thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id} data-site-id={s.id}>
                <td className="yd-strong">{s.name}</td>
                <td><a className="yd-link yd-break" href={s.url} target="_blank" rel="noopener noreferrer">{s.url}</a></td>
                <td>{s.category?.name}</td>
                <td><span className="yd-badge">{s.origin === 'SEED' ? '种子' : s.origin === 'USER' ? '用户投稿' : '后台添加'}</span></td>
                <td className="yd-nowrap">
                  <button type="button" className="yd-link-btn" onClick={() => { setEditingId(s.id); setForm({ categoryId: s.categoryId, name: s.name, url: s.url, desc: s.desc || '', logo: s.logo || '', sort: s.sort }); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>编辑</button>
                  <button type="button" className="yd-link-btn yd-danger" onClick={() => remove(s)}>删除</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} pageSize={pageSize} total={total} loading={loading} onChange={setPage} />
    </div>
  )
}

/* ================= 投稿审核 ================= */
interface SubmissionRow {
  id: string
  name: string
  url: string
  desc: string
  status: string
  reviewNote: string | null
  createdAt: string
  category: { id: string; name: string }
  submitter: { id: string; phone: string; nickname: string | null } | null
}

export function ReviewPanel() {
  const [status, setStatus] = useState('PENDING')
  const [rows, setRows] = useState<SubmissionRow[]>([])
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    try {
      const d = await apiRequest<{ submissions: SubmissionRow[] }>(`/v1/admin/submissions?status=${status}`)
      setRows(d.submissions)
    } catch (e) { setError(e instanceof Error ? e.message : '加载投稿失败') }
  }, [status])

  useEffect(() => { void load() }, [load])

  const review = async (s: SubmissionRow, decision: 'APPROVED' | 'REJECTED') => {
    setError(''); setNotice('')
    const note = (notes[s.id] || '').trim()
    if (decision === 'REJECTED' && !note) { setError(`驳回「${s.name}」前请先在意见栏填写驳回原因`); return }
    try {
      await apiRequest(`/v1/admin/submissions/${s.id}/review`, { method: 'POST', body: { decision, reviewNote: note } })
      setNotice(decision === 'APPROVED' ? `已通过「${s.name}」，现已公开展示` : `已驳回「${s.name}」`)
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : '审核失败'); await load() }
  }

  return (
    <div>
      <Msg error={error} notice={notice} />
      <div className="yd-toolbar">
        {([['PENDING', '待审核'], ['APPROVED', '已通过'], ['REJECTED', '已驳回'], ['ALL', '全部']] as [string, string][]).map(([k, label]) => (
          <button key={k} type="button" className={`yd-tab ${status === k ? 'is-active' : ''}`} onClick={() => setStatus(k)}>{label}</button>
        ))}
      </div>
      {rows.length === 0 ? (
        <div className="yd-panel yd-muted">当前分类下暂无投稿</div>
      ) : rows.map((s) => (
        <div key={s.id} className="yd-panel">
          <div className="yd-head" style={{ marginBottom: 8 }}>
            <h3 className="yd-panel-title" style={{ margin: 0 }}>{s.name} <span className="yd-badge">{s.category?.name}</span></h3>
            <span className="yd-muted yd-small">投稿人：{s.submitter?.phone || '-'} · {formatDate(s.createdAt)}</span>
          </div>
          <p><a className="yd-link" href={s.url} target="_blank" rel="noopener noreferrer">{s.url}</a></p>
          {s.desc && <p className="yd-muted" style={{ marginTop: 6 }}>{s.desc}</p>}
          {s.status === 'PENDING' ? (
            <div className="yd-review-row">
              <input
                className="yd-input"
                placeholder="审核意见（通过可不填；驳回必填原因，投稿人可见）"
                value={notes[s.id] ?? s.reviewNote ?? ''}
                onChange={(e) => setNotes({ ...notes, [s.id]: e.target.value })}
              />
              <button type="button" className="yd-btn yd-btn--solid" onClick={() => review(s, 'APPROVED')}>通过上架</button>
              <button type="button" className="yd-btn yd-btn--soft" onClick={() => review(s, 'REJECTED')}>驳回</button>
            </div>
          ) : (
            <p className="yd-muted yd-small yd-review-readonly" style={{ marginTop: 8 }}>
              已审核（{s.status === 'APPROVED' ? '已通过' : s.status === 'REJECTED' ? '已驳回' : s.status}），不可重复审核。审核意见：{s.reviewNote || '—'}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}

/* ================= 内容发布（文章＋课程视频） ================= */
interface AdminArticle {
  id: string
  category: 'NEWS' | 'MECHANISM' | 'LEARN'
  title: string
  summary: string
  contentHtml: string
  sourceName: string | null
  sourceUrl: string | null
  tags: string[]
  isFeatured: boolean
  isPremium: boolean
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
}

interface LessonDraft { title: string; videoUrl: string; isFree: boolean; durationSec: number }
interface AdminCourse {
  id: string
  title: string
  summary: string
  level: string
  category: string
  isFree: boolean
  priceCents: number
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  lessons: { id: string; title: string; videoUrl: string; isFree: boolean; durationSec: number | null; sort: number }[]
}

interface ArticleDraft { category: 'NEWS' | 'MECHANISM' | 'LEARN'; title: string; summary: string; contentHtml: string; sourceName: string; sourceUrl: string; tagsText: string; isFeatured: boolean; isPremium: boolean; status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' }
const emptyArticle: ArticleDraft = { category: 'NEWS', title: '', summary: '', contentHtml: '', sourceName: '', sourceUrl: '', tagsText: '', isFeatured: false, isPremium: false, status: 'PUBLISHED' }
interface CourseDraft { title: string; summary: string; level: string; category: string; isFree: boolean; priceYuan: string; status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'; lessons: LessonDraft[] }
const emptyCourse: CourseDraft = { title: '', summary: '', level: '入门', category: '平台运营', isFree: true, priceYuan: '0', status: 'PUBLISHED', lessons: [{ title: '', videoUrl: '', isFree: true, durationSec: 0 }] }

export function ContentPanel() {
  const [subTab, setSubTab] = useState<'articles' | 'courses'>('articles')
  const [articles, setArticles] = useState<AdminArticle[]>([])
  const [af, setAf] = useState(emptyArticle)
  const [editArticleId, setEditArticleId] = useState('')
  const [courses, setCourses] = useState<AdminCourse[]>([])
  const [cf, setCf] = useState(emptyCourse)
  const [editCourseId, setEditCourseId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadArticles = useCallback(async () => {
    try { setArticles((await apiRequest<{ items: AdminArticle[] }>('/v1/admin/content/articles')).items) } catch { setArticles([]) }
  }, [])
  const loadCourses = useCallback(async () => {
    try { setCourses((await apiRequest<{ items: AdminCourse[] }>('/v1/admin/content/courses')).items) } catch { setCourses([]) }
  }, [])

  useEffect(() => { void loadArticles(); void loadCourses() }, [loadArticles, loadCourses])

  const saveArticle = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setNotice('')
    const contentHtml = af.contentHtml.includes('<')
      ? af.contentHtml
      : af.contentHtml.split(/\n+/).filter((l) => l.trim()).map((l) => `<p>${l.trim()}</p>`).join('')
    const body = {
      category: af.category, title: af.title, summary: af.summary, contentHtml,
      sourceName: af.sourceName, sourceUrl: af.sourceUrl,
      tags: af.tagsText.split(/[,，]/).map((t) => t.trim()).filter(Boolean).slice(0, 10),
      isFeatured: af.isFeatured, isPremium: af.isPremium, status: af.status,
    }
    try {
      if (editArticleId) {
        await apiRequest(`/v1/admin/content/articles/${editArticleId}`, { method: 'PATCH', body })
        setNotice('文章已更新')
      } else {
        await apiRequest('/v1/admin/content/articles', { method: 'POST', body })
        setNotice(af.status === 'PUBLISHED' ? '文章已发布并公开展示' : '文章已保存（非发布状态不在前台展示）')
      }
      setAf(emptyArticle); setEditArticleId('')
      await loadArticles()
    } catch (e) { setError(e instanceof Error ? e.message : '保存文章失败') }
  }

  const saveCourse = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setNotice('')
    const lessons = cf.lessons.filter((l) => l.title.trim() && l.videoUrl.trim()).map((l, i) => ({
      title: l.title.trim(), videoUrl: l.videoUrl.trim(), isFree: l.isFree, durationSec: Number(l.durationSec) || 0, sort: i,
    }))
    if (lessons.length === 0) { setError('请至少填写一个完整课时（标题 + 视频地址）'); return }
    const body = {
      title: cf.title, summary: cf.summary, level: cf.level, category: cf.category,
      isFree: cf.isFree, priceCents: Math.round(Number(cf.priceYuan || '0') * 100),
      status: cf.status, lessons,
    }
    try {
      if (editCourseId) {
        await apiRequest(`/v1/admin/content/courses/${editCourseId}`, { method: 'PATCH', body })
        setNotice('课程已更新')
      } else {
        await apiRequest('/v1/admin/content/courses', { method: 'POST', body })
        setNotice(cf.status === 'PUBLISHED' ? '课程已发布' : '课程草稿已保存')
      }
      setCf(emptyCourse); setEditCourseId('')
      await loadCourses()
    } catch (e) { setError(e instanceof Error ? e.message : '保存课程失败') }
  }

  const statusLabel = (s: string) => (s === 'PUBLISHED' ? '已发布' : s === 'DRAFT' ? '草稿' : '已归档')
  const catLabel = (c: string) => (c === 'NEWS' ? '最新跨境资讯' : c === 'MECHANISM' ? '平台机制' : '学习网')

  return (
    <div>
      <Msg error={error} notice={notice} />
      <div className="yd-toolbar">
        <button type="button" className={`yd-tab ${subTab === 'articles' ? 'is-active' : ''}`} onClick={() => setSubTab('articles')}>文章发布（学习/资讯/机制）</button>
        <button type="button" className={`yd-tab ${subTab === 'courses' ? 'is-active' : ''}`} onClick={() => setSubTab('courses')}>视频课程发布</button>
      </div>

      {subTab === 'articles' ? (
        <>
          <div className="yd-panel">
            <h3 className="yd-panel-title">{editArticleId ? '编辑文章' : '撰写并发布文章'}</h3>
            <form className="yd-form-grid" onSubmit={saveArticle}>
              <label className="yd-field">
                <span>栏目</span>
                <select className="yd-input" value={af.category} onChange={(e) => setAf({ ...af, category: e.target.value as typeof af.category })}>
                  <option value="NEWS">最新跨境资讯</option><option value="MECHANISM">平台机制</option><option value="LEARN">学习网</option>
                </select>
              </label>
              <label className="yd-field">
                <span>状态</span>
                <select className="yd-input" value={af.status} onChange={(e) => setAf({ ...af, status: e.target.value as typeof af.status })}>
                  <option value="PUBLISHED">直接发布</option><option value="DRAFT">存为草稿</option><option value="ARCHIVED">归档</option>
                </select>
              </label>
              <label className="yd-field yd-span-2"><span>标题 *</span><input className="yd-input" required value={af.title} onChange={(e) => setAf({ ...af, title: e.target.value })} /></label>
              <label className="yd-field yd-span-2"><span>摘要</span><input className="yd-input" value={af.summary} onChange={(e) => setAf({ ...af, summary: e.target.value })} /></label>
              <label className="yd-field yd-span-2">
                <span>正文 *（支持 HTML 标签；纯文本将按换行自动分段，提交后服务端自动过滤危险脚本）</span>
                <textarea className="yd-input yd-textarea" required value={af.contentHtml} onChange={(e) => setAf({ ...af, contentHtml: e.target.value })} />
              </label>
              <label className="yd-field"><span>标签（逗号分隔）</span><input className="yd-input" value={af.tagsText} onChange={(e) => setAf({ ...af, tagsText: e.target.value })} /></label>
              <label className="yd-field"><span>来源名称（选填）</span><input className="yd-input" value={af.sourceName} onChange={(e) => setAf({ ...af, sourceName: e.target.value })} /></label>
              <label className="yd-field"><span>原文链接（选填）</span><input className="yd-input" value={af.sourceUrl} onChange={(e) => setAf({ ...af, sourceUrl: e.target.value })} /></label>
              <label className="yd-check" style={{ alignSelf: 'end', paddingBottom: 12 }}>
                <input type="checkbox" checked={af.isFeatured} onChange={(e) => setAf({ ...af, isFeatured: e.target.checked })} />设为精选
              </label>
              <label className="yd-check yd-span-2" title="勾选后需套餐含学习网精品专栏阅读权限（learn:premium）或全站通看权益方可阅读全文">
                <input type="checkbox" checked={af.isPremium} onChange={(e) => setAf({ ...af, isPremium: e.target.checked })} />设为精品专栏（需学习网精品权益 learn:premium 或全站 VIP 解锁全文，未解锁仅展示摘要）
              </label>
              <div className="yd-span-2 yd-actions-row">
                <button type="submit" className="yd-btn yd-btn--solid">{editArticleId ? '保存修改' : '提交发布'}</button>
                {editArticleId && <button type="button" className="yd-btn yd-btn--soft" onClick={() => { setEditArticleId(''); setAf(emptyArticle) }}>取消编辑</button>}
              </div>
            </form>
          </div>
          <div className="yd-table-wrap">
            <table className="yd-table">
              <thead><tr><th>标题</th><th>栏目</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                {articles.map((a) => (
                  <tr key={a.id}>
                    <td className="yd-strong">{a.title} {a.isPremium && <span className="yd-badge yd-badge--lock">精品</span>}</td>
                    <td>{catLabel(a.category)}</td>
                    <td><span className={`yd-badge ${a.status === 'PUBLISHED' ? 'yd-badge--ok' : ''}`}>{statusLabel(a.status)}</span></td>
                    <td className="yd-nowrap">
                      <button type="button" className="yd-link-btn" onClick={() => {
                        setEditArticleId(a.id)
                        setAf({ category: a.category, title: a.title, summary: a.summary || '', contentHtml: a.contentHtml, sourceName: a.sourceName || '', sourceUrl: a.sourceUrl || '', tagsText: (a.tags || []).join(', '), isFeatured: a.isFeatured, isPremium: a.isPremium, status: a.status })
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}>编辑</button>
                      <button type="button" className="yd-link-btn yd-danger" onClick={async () => { setError(''); setNotice(''); try { await apiRequest(`/v1/admin/content/articles/${a.id}`, { method: 'DELETE' }); await loadArticles() } catch (e) { setError(e instanceof Error ? e.message : '删除失败') } }}>删除</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <div className="yd-panel">
            <h3 className="yd-panel-title">{editCourseId ? '编辑课程' : '新建视频课程'}</h3>
            <form className="yd-form-grid" onSubmit={saveCourse}>
              <label className="yd-field yd-span-2"><span>课程标题 *</span><input className="yd-input" required value={cf.title} onChange={(e) => setCf({ ...cf, title: e.target.value })} /></label>
              <label className="yd-field yd-span-2"><span>课程简介</span><input className="yd-input" value={cf.summary} onChange={(e) => setCf({ ...cf, summary: e.target.value })} /></label>
              <label className="yd-field"><span>课程分类</span><input className="yd-input" value={cf.category} onChange={(e) => setCf({ ...cf, category: e.target.value })} /></label>
              <label className="yd-field"><span>难度级别</span><input className="yd-input" value={cf.level} onChange={(e) => setCf({ ...cf, level: e.target.value })} /></label>
              <label className="yd-field">
                <span>收费方式</span>
                <select className="yd-input" value={cf.isFree ? 'free' : 'paid'} onChange={(e) => setCf({ ...cf, isFree: e.target.value === 'free' })}>
                  <option value="free">免费课程</option><option value="paid">付费课程（会员/权益解锁）</option>
                </select>
              </label>
              <label className="yd-field"><span>参考价格（元，仅展示，不自动扣费）</span><input className="yd-input" type="number" min={0} step="0.01" value={cf.priceYuan} onChange={(e) => setCf({ ...cf, priceYuan: e.target.value })} /></label>
              <label className="yd-field"><span>状态</span>
                <select className="yd-input" value={cf.status} onChange={(e) => setCf({ ...cf, status: e.target.value as typeof cf.status })}>
                  <option value="PUBLISHED">直接发布</option><option value="DRAFT">存为草稿</option><option value="ARCHIVED">归档</option>
                </select>
              </label>
              <div className="yd-span-2">
                <div className="yd-head" style={{ marginBottom: 8 }}><h4 className="yd-strong">课时列表</h4><button type="button" className="yd-link-btn" onClick={() => setCf({ ...cf, lessons: [...cf.lessons, { title: '', videoUrl: '', isFree: false, durationSec: 0 }] })}>+ 添加课时</button></div>
                {cf.lessons.map((l, idx) => (
                  <div key={idx} className="yd-lesson-edit-row">
                    <input className="yd-input" placeholder={`课时 ${idx + 1} 标题`} value={l.title} onChange={(e) => { const next = [...cf.lessons]; next[idx] = { ...l, title: e.target.value }; setCf({ ...cf, lessons: next }) }} />
                    <input className="yd-input" placeholder="视频地址 https://…/lesson.mp4" value={l.videoUrl} onChange={(e) => { const next = [...cf.lessons]; next[idx] = { ...l, videoUrl: e.target.value }; setCf({ ...cf, lessons: next }) }} />
                    <label className="yd-check"><input type="checkbox" checked={l.isFree} onChange={(e) => { const next = [...cf.lessons]; next[idx] = { ...l, isFree: e.target.checked }; setCf({ ...cf, lessons: next }) }} />试看</label>
                    {cf.lessons.length > 1 && <button type="button" className="yd-link-btn yd-danger" onClick={() => setCf({ ...cf, lessons: cf.lessons.filter((_, i) => i !== idx) })}>移除</button>}
                  </div>
                ))}
              </div>
              <div className="yd-span-2 yd-actions-row">
                <button type="submit" className="yd-btn yd-btn--solid">{editCourseId ? '保存课程' : '发布课程'}</button>
                {editCourseId && <button type="button" className="yd-btn yd-btn--soft" onClick={() => { setEditCourseId(''); setCf(emptyCourse) }}>取消编辑</button>}
              </div>
            </form>
          </div>
          <div className="yd-table-wrap">
            <table className="yd-table">
              <thead><tr><th>课程</th><th>模式</th><th>课时数</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.id}>
                    <td className="yd-strong">{c.title}</td>
                    <td>{c.isFree ? '免费' : formatYuan(c.priceCents)}</td>
                    <td>{c.lessons.length}</td>
                    <td>{statusLabel(c.status)}</td>
                    <td className="yd-nowrap">
                      <button type="button" className="yd-link-btn" onClick={() => {
                        setEditCourseId(c.id)
                        setCf({ title: c.title, summary: c.summary || '', level: c.level, category: c.category, isFree: c.isFree, priceYuan: String(c.priceCents / 100), status: c.status, lessons: c.lessons.map((l) => ({ title: l.title, videoUrl: l.videoUrl, isFree: l.isFree, durationSec: l.durationSec || 0 })) })
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}>编辑</button>
                      <button type="button" className="yd-link-btn yd-danger" onClick={async () => { setError(''); setNotice(''); try { await apiRequest(`/v1/admin/content/courses/${c.id}`, { method: 'DELETE' }); await loadCourses() } catch (e) { setError(e instanceof Error ? e.message : '删除失败') } }}>删除</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

/* ================= 套餐与订单 ================= */
export function BillingPanel() {
  const { hasPermission } = useAuth()
  const canPlan = hasPermission('plan:manage')
  const canOrder = hasPermission('order:manage')
  const [plans, setPlans] = useState<PlanItem[]>([])
  const [catalog, setCatalog] = useState<{ code: string; name: string }[]>([])
  const [orders, setOrders] = useState<OrderItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const pageSize = 20
  const [orderStatus, setOrderStatus] = useState('')
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const queryKey = `${page}|${orderStatus}|${keyword}`
  const [loadedKey, setLoadedKey] = useState('')
  const loading = loadedKey !== queryKey
  const reqIdRef = useRef(0)

  const [pf, setPf] = useState({ code: '', name: '', description: '', priceYuan: '99', durationDays: 30, features: ['all_access'], sort: 0 })
  const [planBusy, setPlanBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [payTarget, setPayTarget] = useState<OrderItem | null>(null)
  const [payRef, setPayRef] = useState('')
  const [payError, setPayError] = useState('')
  const [refundTarget, setRefundTarget] = useState<OrderItem | null>(null)
  const [refundReason, setRefundReason] = useState('')
  const [refundError, setRefundError] = useState('')
  const [actionBusy, setActionBusy] = useState(false)

  const featureName = useCallback((code: string) => {
    const hit = catalog.find((f) => f.code === code)
    if (hit) return hit.name
    if (code.startsWith('course:')) return `指定课程解锁（${code.slice(7, 15)}…）`
    return code
  }, [catalog])

  const loadPlans = useCallback(async () => {
    if (!canPlan) return
    try {
      const d = await apiRequest<{ plans: PlanItem[]; featureCatalog: { code: string; name: string }[] }>('/v1/admin/billing/plans')
      setPlans(d.plans)
      setCatalog(d.featureCatalog || [])
    } catch { setPlans([]) }
  }, [canPlan])

  const loadOrders = useCallback(async () => {
    if (!canOrder) return
    const reqId = ++reqIdRef.current
    const key = queryKey
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        ...(orderStatus ? { status: orderStatus } : {}),
        ...(keyword ? { keyword } : {}),
      })
      const d = await apiRequest<{ orders: OrderItem[]; total: number }>(`/v1/admin/billing/orders?${qs}`)
      if (reqId !== reqIdRef.current) return
      setOrders(d.orders)
      setTotal(d.total)
      setLoadedKey(key)
    } catch (e) {
      if (reqId === reqIdRef.current) {
        setError(e instanceof Error ? e.message : '加载订单失败')
        setLoadedKey(key)
      }
    }
  }, [canOrder, orderStatus, keyword, page, queryKey])

  useEffect(() => { void loadPlans() }, [loadPlans])
  useEffect(() => { void loadOrders() }, [loadOrders])

  useEffect(() => {
    const t = window.setTimeout(() => {
      const next = keywordInput.trim()
      if (next === keyword) return
      setKeyword(next)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(t)
  }, [keywordInput, keyword])

  const modalOpen = Boolean(payTarget || refundTarget)
  const closePay = useCallback(() => {
    if (actionBusy) return
    setPayTarget(null)
    setPayRef('')
    setPayError('')
  }, [actionBusy])
  const closeRefund = useCallback(() => {
    if (actionBusy) return
    setRefundTarget(null)
    setRefundReason('')
    setRefundError('')
  }, [actionBusy])

  useEffect(() => {
    if (!modalOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (payTarget) closePay()
      if (refundTarget) closeRefund()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [modalOpen, payTarget, refundTarget, closePay, closeRefund])

  const createPlan = async (e: React.FormEvent) => {
    e.preventDefault()
    if (planBusy) return
    setError(''); setNotice('')
    if (pf.features.length === 0) { setError('请至少勾选一项套餐权益'); return }
    setPlanBusy(true)
    try {
      await apiRequest('/v1/admin/billing/plans', {
        method: 'POST',
        body: {
          code: pf.code, name: pf.name, description: pf.description,
          priceCents: Math.round(Number(pf.priceYuan || '0') * 100),
          durationDays: Number(pf.durationDays) || 30, features: pf.features, sort: Number(pf.sort) || 0, active: true,
        },
      })
      setNotice('套餐已创建并上架')
      setPf({ code: '', name: '', description: '', priceYuan: '99', durationDays: 30, features: ['all_access'], sort: 0 })
      await loadPlans()
    } catch (e) { setError(e instanceof Error ? e.message : '创建套餐失败') } finally {
      setPlanBusy(false)
    }
  }

  const refreshOrdersAfterAction = async (removedFromFilter: boolean) => {
    if (removedFromFilter && orders.length === 1 && page > 1) {
      setPage(page - 1)
    } else {
      await loadOrders()
    }
  }

  const submitPay = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payTarget || actionBusy) return
    setPayError(''); setError(''); setNotice('')
    setActionBusy(true)
    try {
      await apiRequest(`/v1/admin/billing/orders/${payTarget.id}/mark-paid`, {
        method: 'POST',
        body: { transactionRef: payRef.trim() },
      })
      setNotice(`订单 ${payTarget.orderNo} 已确认收款，权益已发放`)
      setPayTarget(null)
      setPayRef('')
      await refreshOrdersAfterAction(Boolean(orderStatus && orderStatus !== 'PAID'))
    } catch (err) {
      setPayError(err instanceof Error ? err.message : '确认收款失败')
      await loadOrders()
    } finally {
      setActionBusy(false)
    }
  }

  const submitRefund = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!refundTarget || actionBusy) return
    setRefundError(''); setError(''); setNotice('')
    setActionBusy(true)
    try {
      await apiRequest(`/v1/admin/billing/orders/${refundTarget.id}/refund`, {
        method: 'POST',
        body: { reason: refundReason.trim() },
      })
      setNotice(`订单 ${refundTarget.orderNo} 已登记退款并按该单时长扣减权益（其它有效购买时长保留）`)
      setRefundTarget(null)
      setRefundReason('')
      await refreshOrdersAfterAction(Boolean(orderStatus && orderStatus !== 'REFUNDED'))
    } catch (err) {
      setRefundError(err instanceof Error ? err.message : '退款登记失败')
      await loadOrders()
    } finally {
      setActionBusy(false)
    }
  }

  const orderStatusText: Record<string, string> = { PENDING: '待支付', PAID: '已支付', CANCELLED: '已取消', REFUNDED: '已退款' }

  return (
    <div>
      <Msg error={error} notice={notice} />
      {canPlan && (
        <>
          <div className="yd-panel">
            <h3 className="yd-panel-title">新建会员套餐</h3>
            <form className="yd-form-grid" onSubmit={createPlan}>
              <label className="yd-field"><span>套餐编码（小写字母/数字/下划线）</span><input className="yd-input" required placeholder="vip_month" value={pf.code} onChange={(e) => setPf({ ...pf, code: e.target.value })} /></label>
              <label className="yd-field"><span>套餐名称</span><input className="yd-input" required placeholder="月度会员" value={pf.name} onChange={(e) => setPf({ ...pf, name: e.target.value })} /></label>
              <label className="yd-field yd-span-2"><span>套餐说明</span><input className="yd-input" value={pf.description} onChange={(e) => setPf({ ...pf, description: e.target.value })} /></label>
              <label className="yd-field"><span>价格（元）</span><input className="yd-input" type="number" min={0} step="0.01" required value={pf.priceYuan} onChange={(e) => setPf({ ...pf, priceYuan: e.target.value })} /></label>
              <label className="yd-field"><span>有效天数</span><input className="yd-input" type="number" min={1} required value={pf.durationDays} onChange={(e) => setPf({ ...pf, durationDays: Number(e.target.value) })} /></label>
              <div className="yd-span-2">
                <div className="yd-muted yd-small" style={{ marginBottom: 8 }}>勾选套餐包含的权益（支持全站通看或单独解锁某门已发布课程）</div>
                <div className="yd-check-group">
                  {(catalog.length > 0 ? catalog : [{ code: 'all_access', name: '全站付费内容通看（VIP 权益）' }]).map((f) => (
                    <label key={f.code} className="yd-check">
                      <input type="checkbox" checked={pf.features.includes(f.code)} onChange={() => setPf({ ...pf, features: pf.features.includes(f.code) ? pf.features.filter((x) => x !== f.code) : [...pf.features, f.code] })} />
                      {f.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="yd-span-2"><button type="submit" className="yd-btn yd-btn--solid" disabled={planBusy}>{planBusy ? '创建中…' : '创建套餐'}</button></div>
            </form>
          </div>
          <div className="yd-table-wrap" style={{ marginBottom: 24 }}>
            <table className="yd-table">
              <thead><tr><th>套餐</th><th>编码</th><th>价格 / 时长</th><th>包含权益</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                {plans.length === 0 && <tr><td colSpan={6} className="yd-muted">暂无套餐</td></tr>}
                {plans.map((p) => (
                  <tr key={p.id}>
                    <td className="yd-strong">{p.name}</td><td>{p.code}</td><td>{formatYuan(p.priceCents)} / {p.durationDays}天</td>
                    <td>{p.features.map((f) => <div key={f} className="yd-small">{featureName(f)}</div>)}</td>
                    <td><span className={`yd-badge ${p.active ? 'yd-badge--ok' : ''}`}>{p.active ? '上架中' : '已下架'}</span></td>
                    <td><button type="button" className="yd-link-btn" onClick={async () => { await apiRequest(`/v1/admin/billing/plans/${p.id}`, { method: 'PATCH', body: { active: !p.active } }); await loadPlans() }}>{p.active ? '下架' : '上架'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {canOrder && (
        <div className="yd-panel" aria-busy={loading || undefined}>
          <div className="yd-toolbar">
            <h3 className="yd-panel-title" style={{ margin: 0 }}>订单管理</h3>
            <input
              className="yd-input yd-search-inline"
              placeholder="搜索订单号 / 手机号 / 昵称"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
            />
            <select className="yd-input yd-select-sm" value={orderStatus} onChange={(e) => { setOrderStatus(e.target.value); setPage(1) }}>
              <option value="">全部状态</option><option value="PENDING">待支付</option><option value="PAID">已支付</option><option value="CANCELLED">已取消</option><option value="REFUNDED">已退款</option>
            </select>
            <button type="button" className="yd-btn yd-btn--soft" disabled={loading} onClick={() => void loadOrders()}>刷新</button>
            <span className="yd-muted">共 {total} 单</span>
          </div>
          <div className="yd-table-wrap yd-orders-table">
            <table className="yd-table">
              <thead><tr><th>订单号 / 用户</th><th>套餐</th><th>金额</th><th>状态</th><th>收款凭证 / 支付时间</th><th>操作</th></tr></thead>
              <tbody>
                {orders.length === 0 && <tr><td colSpan={6} className="yd-muted">暂无符合条件的订单</td></tr>}
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td><div className="yd-strong">{o.orderNo}</div><div className="yd-muted yd-small">{o.user?.phone}{o.user?.nickname ? `（${o.user.nickname}）` : ''}</div></td>
                    <td>{o.plan?.name}<div className="yd-muted yd-small">{o.plan?.durationDays} 天</div></td>
                    <td>{formatYuan(o.amountCents)}</td>
                    <td>
                      <span className={`yd-badge ${o.status === 'PAID' ? 'yd-badge--ok' : o.status === 'PENDING' ? 'yd-badge--pending' : o.status === 'REFUNDED' ? 'yd-badge--bad' : ''}`}>{orderStatusText[o.status] || o.status}</span>
                    </td>
                    <td className="yd-small">
                      {o.channelTradeNo ? <div className="yd-break">流水号：{o.channelTradeNo}</div> : <span className="yd-muted">-</span>}
                      {o.paidAt && <div className="yd-muted">{formatDate(o.paidAt)}</div>}
                    </td>
                    <td className="yd-nowrap">
                      {o.status === 'PENDING' && (
                        <button type="button" className="yd-btn yd-btn--solid" onClick={() => { setPayTarget(o); setPayRef(''); setPayError(''); setError(''); setNotice('') }}>确认收款</button>
                      )}
                      {o.status === 'PAID' && (
                        <button type="button" className="yd-link-btn yd-danger" onClick={() => { setRefundTarget(o); setRefundReason(''); setRefundError(''); setError(''); setNotice('') }}>退款登记</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} pageSize={pageSize} total={total} loading={loading} onChange={(p) => setPage(p)} />
        </div>
      )}

      {payTarget && (
        <div className="yd-modal-mask" onClick={closePay}>
          <div className="yd-modal-card" role="dialog" aria-modal="true" aria-label="确认收款并开通权益" onClick={(e) => e.stopPropagation()}>
            <div className="yd-modal-head">
              <h3 className="yd-modal-title">确认收款并开通权益</h3>
              <button type="button" className="yd-modal-close" aria-label="关闭" disabled={actionBusy} onClick={closePay}>×</button>
            </div>
            <p className="yd-modal-tip">请核对线下已实际到账后再确认，确认后系统将立即为该用户发放权益（重复提交同一流水号会被拒绝）。</p>
            {payError && <div className="yd-alert yd-alert--error">{payError}</div>}
            <div className="yd-panel" style={{ background: '#fafbfc', boxShadow: 'none', padding: '12px 14px' }}>
              <div className="yd-small">订单号：<span className="yd-strong">{payTarget.orderNo}</span></div>
              <div className="yd-small">用户：{payTarget.user?.phone}{payTarget.user?.nickname ? `（${payTarget.user.nickname}）` : ''}</div>
              <div className="yd-small">套餐：{payTarget.plan?.name}（{formatYuan(payTarget.amountCents)} / {payTarget.plan?.durationDays} 天）</div>
            </div>
            <form className="yd-form" onSubmit={submitPay}>
              <label className="yd-field">
                <span>收款流水号 / 转账备注（选填，用于防重复入账核对）</span>
                <input className="yd-input" maxLength={120} placeholder="例如微信/支付宝/银行转账单号" value={payRef} onChange={(e) => setPayRef(e.target.value)} autoFocus />
              </label>
              <div className="yd-actions-row">
                <button type="submit" className="yd-btn yd-btn--solid" disabled={actionBusy}>{actionBusy ? '开通中…' : '确认已收款并开通'}</button>
                <button type="button" className="yd-btn yd-btn--soft" disabled={actionBusy} onClick={closePay}>取消</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {refundTarget && (
        <div className="yd-modal-mask" onClick={closeRefund}>
          <div className="yd-modal-card" role="dialog" aria-modal="true" aria-label="退款登记确认" onClick={(e) => e.stopPropagation()}>
            <div className="yd-modal-head">
              <h3 className="yd-modal-title">退款登记确认</h3>
              <button type="button" className="yd-modal-close" aria-label="关闭" disabled={actionBusy} onClick={closeRefund}>×</button>
            </div>
            <p className="yd-modal-tip">
              此处仅登记线下退款并扣减本订单对应时长（{refundTarget.plan?.durationDays} 天）的权益；若用户还有其它已购订单，剩余有效时长将保留。请先在微信/支付宝等渠道完成实际退款操作。
            </p>
            {refundError && <div className="yd-alert yd-alert--error">{refundError}</div>}
            <div className="yd-panel" style={{ background: '#fafbfc', boxShadow: 'none', padding: '12px 14px' }}>
              <div className="yd-small">订单号：<span className="yd-strong">{refundTarget.orderNo}</span></div>
              <div className="yd-small">用户：{refundTarget.user?.phone}{refundTarget.user?.nickname ? `（${refundTarget.user.nickname}）` : ''}</div>
              <div className="yd-small">套餐：{refundTarget.plan?.name}（{formatYuan(refundTarget.amountCents)}）</div>
              {refundTarget.channelTradeNo && <div className="yd-small">原收款流水号：{refundTarget.channelTradeNo}</div>}
            </div>
            <form className="yd-form" onSubmit={submitRefund}>
              <label className="yd-field">
                <span>退款原因（选填，记入审计日志）</span>
                <input className="yd-input" maxLength={200} placeholder="例如：用户重复支付 / 协商退款" value={refundReason} onChange={(e) => setRefundReason(e.target.value)} autoFocus />
              </label>
              <div className="yd-actions-row">
                <button type="submit" className="yd-btn yd-btn--solid yd-btn--danger" style={{ background: '#d92d20', borderColor: '#d92d20', color: '#fff' }} disabled={actionBusy}>{actionBusy ? '处理中…' : '确认已退款并扣减权益'}</button>
                <button type="button" className="yd-btn yd-btn--soft" disabled={actionBusy} onClick={closeRefund}>取消</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

/* ================= 操作审计日志（只读） ================= */
interface AuditLogRow {
  id: string
  action: string
  targetType: string | null
  targetId: string | null
  detail: Record<string, unknown> | null
  ip: string | null
  createdAt: string
  actor: { id: string; phone: string; nickname: string | null } | null
}

const AUDIT_ACTION_LABELS: Record<string, string> = {
  'user.create': '手工开通账号',
  'user.disable': '停用账号',
  'user.enable': '启用账号',
  'user.roles.update': '调整用户角色',
  'user.password.reset': '重置用户密码',
  'role.create': '新建角色',
  'role.update': '修改角色权限',
  'role.delete': '删除角色',
  'category.create': '新建分栏',
  'category.update': '修改分栏',
  'category.delete': '删除分栏',
  'site.create': '后台添加网址',
  'site.update': '修改网址内容',
  'site.delete': '删除网址',
  'submission.approve': '投稿审核通过',
  'submission.reject': '投稿审核驳回',
  'article.create': '发布文章',
  'article.update': '更新文章',
  'article.delete': '删除文章',
  'course.create': '发布课程',
  'plan.create': '新建套餐',
  'plan.update': '修改套餐',
  'order.mark_paid': '确认订单收款',
  'order.refund': '订单退款',
  'order.cancel': '买家取消订单',
  'user.register': '短信注册账号',
  'user.password.change': '本人修改密码',
  'submission.create': '用户提交投稿',
  'course.update': '更新课程',
  'course.delete': '删除课程',
}

export function AuditPanel() {
  const [logs, setLogs] = useState<AuditLogRow[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [actionFilter, setActionFilter] = useState('')
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [reloadTick, setReloadTick] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const pageSize = 20

  useEffect(() => {
    const t = window.setTimeout(() => {
      const next = keywordInput.trim()
      if (next === keyword) return
      setKeyword(next)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(t)
  }, [keywordInput, keyword])

  const loadLogs = useCallback(async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
      if (actionFilter) qs.set('action', actionFilter)
      if (keyword) qs.set('keyword', keyword)
      const d = await apiRequest<{ logs: AuditLogRow[]; total: number }>(`/v1/admin/audit-logs?${qs}`)
      setLogs(d.logs)
      setTotal(d.total)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载操作日志失败')
      setLogs([])
    } finally {
      setLoading(false)
    }
  }, [page, actionFilter, keyword])

  useEffect(() => { void loadLogs() }, [loadLogs, reloadTick])

  return (
    <div className="yd-audit-panel">
      <Msg error={error} notice="" />
      <div className="yd-panel">
        <div className="yd-head" style={{ marginBottom: 10 }}>
          <h3 className="yd-panel-title" style={{ margin: 0 }}>操作审计日志 <span className="yd-muted yd-small">（只读记录，共 {total} 条）</span></h3>
        </div>
        <p className="yd-muted yd-small" style={{ marginTop: 0 }}>
          自动记录后台开通账号、重置密码、角色权限调整、网址与投稿审核、文章发布、套餐变更、订单收款与退款等关键操作；查询本身不写入审计。
        </p>
        <div className="yd-toolbar" style={{ flexWrap: 'wrap' }}>
          <select
            className="yd-input yd-select-sm"
            value={actionFilter}
            aria-label="按操作类型筛选"
            onChange={(e) => { setActionFilter(e.target.value); setPage(1) }}
          >
            <option value="">全部操作类型</option>
            {Object.entries(AUDIT_ACTION_LABELS).map(([code, label]) => (
              <option key={code} value={code}>{label}（{code}）</option>
            ))}
          </select>
          <input
            className="yd-input yd-search-inline"
            placeholder="搜索操作人手机号 / 昵称 / 目标 ID / IP"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
          />
          <button type="button" className="yd-btn yd-btn--soft" onClick={() => setReloadTick((t) => t + 1)} disabled={loading}>刷新</button>
        </div>
        <div className="yd-table-wrap">
          <table className="yd-table yd-audit-table">
            <thead>
              <tr><th>时间</th><th>操作人</th><th>操作</th><th>操作对象</th><th>详情摘要</th><th>IP</th></tr>
            </thead>
            <tbody>
              {logs.map((l) => {
                const label = AUDIT_ACTION_LABELS[l.action] || l.action
                const hasDetail = !!l.detail && typeof l.detail === 'object' && Object.keys(l.detail).length > 0
                const oneLine = hasDetail ? JSON.stringify(l.detail) : ''
                const pretty = hasDetail ? JSON.stringify(l.detail, null, 2) : ''
                return (
                  <tr key={l.id}>
                    <td className="yd-nowrap">{formatDate(l.createdAt)}</td>
                    <td>
                      {l.actor ? (
                        <>
                          <div className="yd-strong">{l.actor.nickname || l.actor.phone}</div>
                          {l.actor.nickname && <div className="yd-muted yd-small">{l.actor.phone}</div>}
                        </>
                      ) : <span className="yd-muted">系统 / 已注销账号</span>}
                    </td>
                    <td>
                      <span className="yd-badge">{label}</span>
                      <div className="yd-muted yd-small">{l.action}</div>
                    </td>
                    <td className="yd-audit-target">
                      <div>{l.targetType || '-'}</div>
                      {l.targetId && <div className="yd-muted yd-small yd-break-all">{l.targetId}</div>}
                    </td>
                    <td>
                      {hasDetail ? (
                        <>
                          <div className="yd-small yd-audit-preview" title={oneLine}>{oneLine.length > 72 ? `${oneLine.slice(0, 72)}…` : oneLine}</div>
                          <details className="yd-small">
                            <summary style={{ cursor: 'pointer' }} className="yd-muted">完整 JSON</summary>
                            <pre className="yd-audit-json">{pretty}</pre>
                          </details>
                        </>
                      ) : <span className="yd-muted">-</span>}
                    </td>
                    <td className="yd-nowrap yd-small">{l.ip || '-'}</td>
                  </tr>
                )
              })}
              {!loading && logs.length === 0 && (
                <tr><td colSpan={6} className="yd-muted" style={{ textAlign: 'center' }}>暂无匹配的操作日志</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pager page={page} pageSize={pageSize} total={total} loading={loading} onChange={setPage} />
      </div>
    </div>
  )
}
