import { describe, expect, it } from 'vitest'
import { redundantEbayFlowTabIds } from '../ebayFlowTabs'

/**
 * 用户口径（2026-12-15 拍板）：点一次「eBay保存发布」只留一个刊登页签；
 * 自动关闭只针对「本次流程自己开出的多余刊登页签」，用户手动开的页签永不进这个清单。
 * 本模块只做一件事：从本次流程自己返回的页签号里挑出该关的那些，调用方照单关闭。
 */
describe('本次流程多余刊登页签 · 关闭清单', () => {
  it('重建另起新页签时，第一次那张进清单，最终那张保留', () => {
    expect(redundantEbayFlowTabIds(['ebay-a', 'ebay-b'], 'ebay-b')).toEqual(['ebay-a'])
  })
  it('重建复用了同一张页签时清单为空：一个页签都不关', () => {
    expect(redundantEbayFlowTabIds(['ebay-a', 'ebay-a'], 'ebay-a')).toEqual([])
  })
  it('空号、缺号一律丢弃，绝不把空串当页签号去关', () => {
    expect(redundantEbayFlowTabIds(['', null, undefined, 'ebay-a'], 'ebay-b')).toEqual(['ebay-a'])
  })
  it('同一张页签重复出现只关一次', () => {
    expect(redundantEbayFlowTabIds(['ebay-a', 'ebay-a', 'ebay-b'], 'ebay-b')).toEqual(['ebay-a'])
  })
  it('清单外的页签永不出现：只认调用方传进来的流程页签', () => {
    expect(redundantEbayFlowTabIds([], 'ebay-b')).toEqual([])
    expect(redundantEbayFlowTabIds(['ebay-a'], '')).toEqual(['ebay-a'])
  })
})
