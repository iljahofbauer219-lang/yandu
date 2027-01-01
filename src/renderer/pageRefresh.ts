import { useContext, useEffect, useRef } from 'react'
import { PageVisibilityContext } from './PageFrame'

export const PAGE_REFRESH_EVENT = 'yd:page-refresh'

export function dispatchPageRefresh(): void {
  window.dispatchEvent(new Event(PAGE_REFRESH_EVENT))
}

// 顶栏「刷新」只重拉当前可见页数据：隐藏保活实例不挂监听，避免后台页抢刷与串话；
// 处理器经 ref 转发，重拉函数每次渲染更新也不重建监听。
export function usePageRefresh(onRefresh: () => void | Promise<void>): void {
  const pageVisible = useContext(PageVisibilityContext)
  const onRefreshRef = useRef(onRefresh)
  onRefreshRef.current = onRefresh

  useEffect(() => {
    if (!pageVisible) return
    const run = () => { void onRefreshRef.current() }
    window.addEventListener(PAGE_REFRESH_EVENT, run)
    return () => window.removeEventListener(PAGE_REFRESH_EVENT, run)
  }, [pageVisible])
}