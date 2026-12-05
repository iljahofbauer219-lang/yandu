import { describe, expect, it } from 'vitest'

const load = () => import('../navLanding.js').catch(() => null)
const call = async (current: string, requested: string) => {
  const mod = await load()
  return mod!.isExpectedLanding(current, requested)
}

const detail = 'https://www.gigab2b.com/index.php?route=product/product&product_id=1091290'
const category = 'https://www.gigab2b.com/index.php?route=product/category&product_category_id=10065'
const home = 'https://www.gigab2b.com/index.php?route=common/home'

describe('导航落地判定（ERR_ABORTED 兜底不得把无关页当落地）', () => {
  it('提供 isExpectedLanding 纯函数', async () => {
    const mod = await load()
    expect(typeof mod?.isExpectedLanding).toBe('function')
  })
  it('同商品详情落地（含额外参数/主机 www 差异）算命中', async () => {
    expect(await call(detail, detail)).toBe(true)
    expect(await call(detail + '&path=10065', detail)).toBe(true)
    expect(await call('https://gigab2b.com/index.php?route=product/product&product_id=1091290', detail)).toBe(true)
  })
  it('停在首页/类目/他商品一律不算落地', async () => {
    expect(await call(home, detail)).toBe(false)
    expect(await call(category, detail)).toBe(false)
    expect(await call('https://www.gigab2b.com/index.php?route=product/product&product_id=848091', detail)).toBe(false)
  })
  it('类目页按 category_id 判定', async () => {
    expect(await call(category, category)).toBe(true)
    expect(await call('https://www.gigab2b.com/index.php?route=product/category&product_category_id=10015', category)).toBe(false)
  })
  it('空/坏 URL 不算落地', async () => {
    expect(await call('', detail)).toBe(false)
    expect(await call('about:blank', detail)).toBe(false)
    expect(await call('not a url', detail)).toBe(false)
  })
})