import { useMemo, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { PageShell } from '../components/PageShell'
import { AuditPanel, BillingPanel, CategoriesPanel, ContentPanel, ReviewPanel, RolesPanel, SitesPanel, UsersPanel } from './adminPanels'

interface Props {
  base: string
  onBack: () => void
  onOpenTools: () => void
  onNavigate: (key: string) => void
}

export function AdminPage({ base, onBack, onOpenTools, onNavigate }: Props) {
  const { user, loading, hasPermission, canAccessAdmin } = useAuth()

  const tabs = useMemo(() => [
    { key: 'users', label: '用户管理', show: hasPermission('user:manage'), node: <UsersPanel /> },
    { key: 'roles', label: '权限与角色', show: hasPermission('role:manage'), node: <RolesPanel /> },
    { key: 'categories', label: '分栏管理', show: hasPermission('category:manage'), node: <CategoriesPanel /> },
    { key: 'sites', label: '网址内容', show: hasPermission('site:manage'), node: <SitesPanel /> },
    { key: 'review', label: '投稿审核', show: hasPermission('submission:review'), node: <ReviewPanel /> },
    { key: 'content', label: '学习/资讯/视频发布', show: hasPermission('content:manage'), node: <ContentPanel /> },
    { key: 'billing', label: '套餐与订单', show: hasPermission('plan:manage') || hasPermission('order:manage'), node: <BillingPanel /> },
    { key: 'audit', label: '操作日志', show: hasPermission('audit:view'), node: <AuditPanel /> },
  ].filter((t) => t.show), [hasPermission])

  const [active, setActive] = useState('')
  const current = tabs.find((t) => t.key === active) || tabs[0]

  return (
    <PageShell
      base={base}
      title="后台管理"
      subtitle="用户与权限管理、网址与分栏维护、投稿审核、内容发布与订单权益管理"
      activeKey="admin"
      crumb="后台管理"
      onBack={onBack}
      onOpenTools={onOpenTools}
      onNavigate={onNavigate}
    >
      {loading ? (
        <div className="yd-panel yd-muted">正在校验登录状态…</div>
      ) : !user ? (
        <div className="yd-panel yd-login-gate">
          <h3>请先登录管理员账号</h3>
          <p className="yd-muted">后台管理需要登录并具备相应权限。</p>
          <button type="button" className="yd-btn yd-btn--solid" onClick={() => onNavigate('login')}>前往登录</button>
        </div>
      ) : !canAccessAdmin || tabs.length === 0 ? (
        <div className="yd-panel yd-empty-box">
          <h3>无后台访问权限</h3>
          <p className="yd-muted">当前账号（{user.phone}）为普通用户角色，如需后台权限请联系超级管理员分配。</p>
        </div>
      ) : (
        <div className="yd-admin-layout">
          <aside className="yd-admin-side" aria-label="后台功能菜单">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                className={`yd-admin-menu${current?.key === t.key ? ' is-active' : ''}`}
                onClick={() => setActive(t.key)}
              >
                {t.label}
              </button>
            ))}
          </aside>
          <div className="yd-admin-body">{current?.node}</div>
        </div>
      )}
    </PageShell>
  )
}
