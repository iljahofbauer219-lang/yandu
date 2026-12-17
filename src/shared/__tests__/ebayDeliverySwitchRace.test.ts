import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 现网取证 2026-12-17（活体 CDP 逐次导航记录）：
 * 从美国态点「中国」→ 1.1s 导航 ?lang=zh-CN、1.5s 页面已是简体中文；
 * 4.4s 又出现一条 ?lang=en-US 导航、4.8s 页面翻回英文；10.3s 按钮落成「美国」。
 * 反向（点「美国」）同样在 9.1s 冒出一条 ?lang=zh-CN 导航。
 * 根因＝渲染层自动生效 syncEbayDeliveryLanguage 在手动切换在途时被插队：
 * 在途守卫只比对 attempt.country===stored，而手动切换期间 stored 还是旧值、
 * attempt.country 是新目标，判定成「需要自动生效」→ 发起第二条切换序列，
 * 两条序列交错导航，页面在中英之间来回翻。
 */
const appSource = readFileSync(path.join(__dirname, '..', '..', 'renderer', 'App.tsx'), 'utf8')

const slice = (source: string, from: string, to: string) => {
  const start = source.indexOf(from)
  expect(start, `${from} 必须存在`).toBeGreaterThan(-1)
  const rest = source.slice(start)
  const end = rest.indexOf(to, from.length)
  return end === -1 ? rest : rest.slice(0, end)
}

const sync = () => slice(appSource, 'const syncEbayDeliveryLanguage', 'useEffect(()=>{if(!activeStore)return;const stored=')
const handler = () => slice(appSource, 'const switchEbayDeliveryCountry', 'const translateEbayPage')

describe('收货地切换单飞 · 在途不得被自动生效插队', () => {
  it('发起读回之前先判在途：在途时直接返回，不读回、不写存储、不发起第二条序列', () => {
    const body = sync()
    const guard = body.indexOf('inFlight)return')
    const readback = body.indexOf('getEbayDeliveryLanguage()')
    expect(guard).toBeGreaterThan(-1)
    expect(readback).toBeGreaterThan(-1)
    expect(guard).toBeLessThan(readback)
  })

  it('读回是异步的：await 之后必须再判一次在途，读回期间发起的切换让本次读回作废', () => {
    const body = sync()
    const readback = body.indexOf('await window.desktop.browser.getEbayDeliveryLanguage()')
    const after = body.indexOf('inFlight)return', readback + 1)
    const apply = body.indexOf('shouldAutoApplyEbayDeliveryNow(')
    expect(readback).toBeGreaterThan(-1)
    expect(after).toBeGreaterThan(readback)
    expect(after).toBeLessThan(apply)
  })

  it('在途判定按店铺维度：别的店铺在途不拦本店同步', () => {
    expect(sync()).toContain('storeId===store.id')
  })

  it('手动切换仍然先登记在途再发 IPC，结束后落为已尝试', () => {
    const body = handler()
    expect(body).toContain('inFlight:true')
    expect(body.indexOf('inFlight:true')).toBeLessThan(body.indexOf('setEbayDeliveryCountry(country)'))
    expect(body).toContain('inFlight:false')
  })

  it('既有口径不破：读回收敛清记忆、抑制分支先于存储写回', () => {
    const body = sync()
    expect(body).toContain('stored===live){ebayDeliveryAutoApplyRef.current=null}')
    const suppress = body.indexOf('ebayDeliveryAutoApplyRef.current.storeId===store.id){return}')
    const write = body.indexOf('localStorage.setItem(ebayDeliveryCountryStorageKey(')
    expect(suppress).toBeGreaterThan(-1)
    expect(write).toBeGreaterThan(suppress)
  })

  it('自动生效与菜单仍走同一条切换链路，不另开第二条实现', () => {
    expect(sync()).toContain('void switchEbayDeliveryCountry(')
    expect(sync()).not.toContain('window.desktop.browser.setEbayDeliveryCountry(')
  })
})
