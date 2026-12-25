import { useEffect, useState } from 'react'
import { apiRequest, type NavPublicCategory } from './client'

let cache: NavPublicCategory[] | null = null
let inflight: Promise<NavPublicCategory[]> | null = null

export function loadPublicNav(force = false): Promise<NavPublicCategory[]> {
  if (cache && !force) return Promise.resolve(cache)
  if (!inflight || force) {
    inflight = apiRequest<{ categories: NavPublicCategory[] }>('/v1/public/nav', { auth: false })
      .then((d) => {
        cache = d.categories
        return d.categories
      })
      .catch(() => [])
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}

/** 拉取数据库分栏与已过审网址；接口不可达时返回空数组，页面回退纯静态数据 */
export function usePublicNav() {
  const [categories, setCategories] = useState<NavPublicCategory[]>(cache || [])
  useEffect(() => {
    let alive = true
    loadPublicNav().then((list) => {
      if (alive) setCategories(list)
    })
    return () => {
      alive = false
    }
  }, [])
  return categories
}
