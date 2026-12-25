import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, apiRequest, formatDate, formatYuan, type EntitlementItem, type OrderItem, type PlanItem } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { PageShell } from '../components/PageShell'
import { Pager } from '../components/Pager'

interface Props {
  base: string
  onBack: () => void
  onOpenTools: () => void
  onNavigate: (key: string) => void
}

const ORDER_STATUS: Record<string, { text: string; cls: string }> = {
  PENDING: { text: '待确认收款', cls: 'yd-badge--pending' },
  PAID: { text: '已支付开通', cls: 'yd-badge--ok' },
  CANCELLED: { text: '已取消', cls: '' },
  REFUNDED: { text: '已退款', cls: 'yd-badge--bad' },
}

export function PricingPage({ base, onBack, onOpenTools, onNavigate }: Props) {
  const { user } = useAuth()
  const [plans, setPlans] = useState<PlanItem[]>([])
  const [featureCatalog, setFeatureCatalog] = useState<{ code: string; name: string }[]>([])
  const [orders, setOrders] = useState<OrderItem[]>([])
  const [orderTotal, setOrderTotal] = useState(0)
  const [orderPage, setOrderPage] = useState(1)
  const orderPageSize = 10
  const ordersReqRef = useRef(0)
  const [entitlements, setEntitlements] = useState<EntitlementItem[]>([])
  const [busyPlanId, setBusyPlanId] = useState('')
  const [busyOrderId, setBusyOrderId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const featureName = useCallback((code: string) => {
    const hit = featureCatalog.find((f) => f.code === code)
    if (hit) return hit.name
    if (code.startsWith('course:')) return '指定付费课程解锁权益'
    return code
  }, [featureCatalog])

  const loadMine = useCallback(async () => {
    if (!user) { setOrders([]); setOrderTotal(0); setEntitlements([]); return }
    const reqId = ++ordersReqRef.current
    try {
      const [o, e] = await Promise.all([
        apiRequest<{ orders: OrderItem[]; total: number }>(`/v1/orders/mine?page=${orderPage}&pageSize=${orderPageSize}`),
        apiRequest<{ entitlements: EntitlementItem[] }>('/v1/entitlements/mine'),
      ])
      if (reqId !== ordersReqRef.current) return
      setOrders(o.orders)
      setOrderTotal(o.total)
      setEntitlements(e.entitlements)
    } catch {
      // 登录态过期时静默
    }
  }, [user, orderPage])

  useEffect(() => {
    apiRequest<{ plans: PlanItem[]; featureCatalog: { code: string; name: string }[] }>('/v1/public/plans', { auth: false })
      .then((d) => { setPlans(d.plans); setFeatureCatalog(d.featureCatalog || []) })
      .catch(() => setPlans([]))
  }, [])

  useEffect(() => { void loadMine() }, [loadMine])

  const buy = async (plan: PlanItem) => {
    if (!user) { onNavigate('login'); return }
    setError('')
    setNotice('')
    setBusyPlanId(plan.id)
    try {
      const d = await apiRequest<{ payment: { instructions: string } }>('/v1/orders', {
        method: 'POST',
        body: { planId: plan.id },
      })
      setNotice(d.payment.instructions)
      if (orderPage !== 1) setOrderPage(1)
      else await loadMine()
    } catch (err) {
      setError(err instanceof Error ? err.message : '下单失败')
      if (err instanceof ApiError && err.status === 409 && orderPage !== 1) setOrderPage(1)
      else await loadMine()
    } finally {
      setBusyPlanId('')
    }
  }

  const cancel = async (id: string) => {
    if (busyOrderId) return
    setError('')
    setNotice('')
    setBusyOrderId(id)
    try {
      await apiRequest(`/v1/orders/${id}/cancel`, { method: 'POST' })
      setNotice('订单已取消，可重新下单')
      await loadMine()
    } catch (err) {
      setError(err instanceof Error ? err.message : '取消失败')
      await loadMine()
    } finally {
      setBusyOrderId('')
    }
  }

  return (
    <PageShell
      base={base}
      title="会员套餐与权益"
      subtitle="开通会员解锁精品课程与专属内容（收费准备阶段：人工确认收款，不自动扣费）"
      activeKey="pricing"
      onBack={onBack}
      onOpenTools={onOpenTools}
      onNavigate={onNavigate}
    >
      <div className="yd-alert yd-alert--info">
        平台当前处于收费准备阶段，<b>未接入真实在线扣费</b>。下单后生成待支付订单，由管理员确认线下收款后在后台开通权益；订单与退款记录全程可追溯。
      </div>
      {error && <div className="yd-alert yd-alert--error">{error}</div>}
      {notice && <div className="yd-alert yd-alert--ok">{notice}</div>}

      {plans.length === 0 ? (
        <div className="yd-panel yd-empty-box">
          <h3>套餐即将上架</h3>
          <p className="yd-muted">管理员可在「后台管理 → 套餐与订单」中创建会员套餐。</p>
        </div>
      ) : (
        <div className="yd-plan-grid">
          {plans.map((p) => (
            <div key={p.id} className="yd-panel yd-plan-card">
              <h3>{p.name}</h3>
              <div className="yd-plan-price">{formatYuan(p.priceCents)}<small> / {p.durationDays} 天</small></div>
              {p.description && <p className="yd-muted">{p.description}</p>}
              <ul className="yd-plan-features">
                {p.features.map((f) => <li key={f}>✓ {featureName(f)}</li>)}
              </ul>
              <button
                type="button"
                className="yd-btn yd-btn--solid yd-submit-btn"
                disabled={busyPlanId === p.id}
                onClick={() => buy(p)}
              >
                {user ? (busyPlanId === p.id ? '下单中…' : '立即下单开通') : '登录后下单'}
              </button>
            </div>
          ))}
        </div>
      )}

      {user && (
        <>
          <div className="yd-panel">
            <div className="yd-toolbar" style={{ marginBottom: 12 }}>
              <h2 className="yd-panel-title" style={{ margin: 0 }}>我的订单</h2>
              <span className="yd-muted">共 {orderTotal} 笔</span>
              <button type="button" className="yd-btn yd-btn--soft" style={{ marginLeft: 'auto' }} onClick={() => void loadMine()}>刷新</button>
            </div>
            {orders.length === 0 ? (
              <p className="yd-muted">暂无订单</p>
            ) : (
              <div className="yd-table-wrap">
                <table className="yd-table">
                  <thead>
                    <tr><th>订单号</th><th>套餐</th><th>金额</th><th>状态</th><th>下单时间</th><th>操作</th></tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => {
                      const st = ORDER_STATUS[o.status] || { text: o.status, cls: '' }
                      return (
                        <tr key={o.id}>
                          <td className="yd-nowrap">{o.orderNo}</td>
                          <td>{o.plan?.name}</td>
                          <td>{formatYuan(o.amountCents)}</td>
                          <td><span className={`yd-badge ${st.cls}`}>{st.text}</span></td>
                          <td className="yd-nowrap">{formatDate(o.createdAt)}</td>
                          <td>{o.status === 'PENDING' && <button type="button" className="yd-link-btn" disabled={busyOrderId === o.id} onClick={() => cancel(o.id)}>取消订单</button>}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <Pager page={orderPage} pageSize={orderPageSize} total={orderTotal} onChange={(p) => setOrderPage(p)} />
          </div>

          <div className="yd-panel">
            <h2 className="yd-panel-title">我的权益</h2>
            {entitlements.length === 0 ? (
              <p className="yd-muted">暂无已开通权益</p>
            ) : (
              <div className="yd-table-wrap">
                <table className="yd-table">
                  <thead><tr><th>权益内容</th><th>状态</th><th>有效期至</th></tr></thead>
                  <tbody>
                    {entitlements.map((e) => (
                      <tr key={e.id}>
                        <td>{featureName(e.featureCode)}</td>
                        <td><span className={`yd-badge ${e.status === 'ACTIVE' ? 'yd-badge--ok' : 'yd-badge--bad'}`}>{e.status === 'ACTIVE' ? '生效中' : e.status === 'REVOKED' ? '已收回' : '已过期'}</span></td>
                        <td>{e.endsAt ? formatDate(e.endsAt) : '长期有效'}</td>
                      </tr>
                    ))}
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
