import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../../..')
const appSource = readFileSync(path.join(ROOT, 'src/renderer/App.tsx'), 'utf8')

describe('优品仓库首帧阶段分区守卫', () => {
  it('优品列表须等本地行与发布核验双就绪才渲染，杜绝已进线上发布的产品闪现', () => {
    const line = appSource.split('\n').find(entry => entry.includes('const premiumStageDrafts='))
    expect(line, 'premiumStageDrafts 定义存在').toBeTruthy()
    expect(line).toContain('localProductsReady')
    expect(line).toContain('localProducts.some')
    expect(appSource).toContain('setLocalProductsReady(true)')
    expect(appSource).toContain('setLocalProductsReady(false)')
  })
  it('本地行加载链须在 storeScope 切换时重置就绪标志', () => {
    const effect = appSource.slice(appSource.indexOf('setSelectedCategoryId(\'ALL\');setPremiumCategoryId(\'ALL\')'), appSource.indexOf('setSelectedCategoryId(\'ALL\');setPremiumCategoryId(\'ALL\')') + 1600)
    expect(effect).toContain('setLocalProductsReady(false)')
    expect(effect).toContain('refreshEbayStoreData()')
    const loader = appSource.slice(appSource.indexOf('const refreshEbayStoreData=()=>{'), appSource.indexOf('useEffect(()=>{setSelectedCategoryId(\'ALL\')'))
    expect(loader).toContain('setLocalProductsReady(true)')
  })
})
