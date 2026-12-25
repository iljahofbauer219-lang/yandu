import { useContext, useEffect, useRef } from 'react'
import { PageVisibilityContext } from './PageFrame'

export const EMPLOYEE_HUB_PREFILL_KEY = 'aiEmployee.hubPrefill'
export const EMPLOYEE_HUB_PREFILL_EVENT = 'yd:employee-hub-prefill'

type PrefillWriteStorage = Pick<Storage, 'setItem' | 'removeItem'>
type PrefillReadStorage = Pick<Storage, 'getItem' | 'removeItem'>

export function publishEmployeeHubPrefill(
  prefillQuery: string | undefined,
  storage: PrefillWriteStorage,
  dispatch?: () => void
): void {
  try {
    if (prefillQuery && prefillQuery.trim()) storage.setItem(EMPLOYEE_HUB_PREFILL_KEY, prefillQuery)
    else storage.removeItem(EMPLOYEE_HUB_PREFILL_KEY)
  } catch { /* ignore quota / private mode */ }
  dispatch?.()
}

export function consumeEmployeeHubPrefill(storage: PrefillReadStorage): string | null {
  try {
    const pending = storage.getItem(EMPLOYEE_HUB_PREFILL_KEY)
    if (pending) storage.removeItem(EMPLOYEE_HUB_PREFILL_KEY)
    return pending && pending.trim() ? pending.trim() : null
  } catch {
    return null
  }
}

// 只有当前可见的工作台（PageVisibilityContext 为 true）才消费并监听：
// 隐藏保活实例不挂监听、不抢键；激活（首次挂载或 show 由 false 变 true）时消费 sessionStorage，可见期间由事件即时消费。
export function useEmployeeHubPrefill(onPrefill: (text: string) => void): void {
  const pageVisible = useContext(PageVisibilityContext)
  const onPrefillRef = useRef(onPrefill)
  onPrefillRef.current = onPrefill

  useEffect(() => {
    if (!pageVisible) return
    const consume = () => {
      const text = consumeEmployeeHubPrefill(sessionStorage)
      if (text) onPrefillRef.current(text)
    }
    consume()
    window.addEventListener(EMPLOYEE_HUB_PREFILL_EVENT, consume)
    return () => window.removeEventListener(EMPLOYEE_HUB_PREFILL_EVENT, consume)
  }, [pageVisible])
}
