/**
 * 读取政策与类目属性只走后台视图、读完即关（2026-12-15 用户拍板）。
 * 根因取证：inspectEbayListingRequirements 无条件 newEbayTab 开可见页签且全程无 closeTab，
 * 进发布编辑器时的自动静默读因此多弹一个空白刊登页签（并让 eBay 多建一条空草稿）。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const ws = readFileSync(path.resolve(__dirname, '../BrowserWorkspace.ts'), 'utf8')
const main = readFileSync(path.resolve(__dirname, '../../main.ts'), 'utf8')
const start = ws.indexOf('async inspectEbayListingRequirements(')
const end = ws.indexOf('private buildInspectRequirementsScript()', start)
const seg = ws.slice(start, end)

describe('读取刊登规则 · 后台视图读完即关', () => {
  it('读取函数段可定位（守卫锚点没漂）', () => {
    expect(start).toBeGreaterThan(0)
    expect(end).toBeGreaterThan(start)
  })
  it('绝不再开可见页签', () => {
    expect(seg).not.toContain('newEbayTab(')
  })
  it('后台视图同店铺登录分区、给足尺寸并关后台节流（未附着视图 0×0 时 eBay 表单不渲染字段）', () => {
    expect(seg).toContain('partition:`persist:login:${accountId}`')
    expect(seg).toContain('view.setBounds({x:0,y:0,width:1280,height:900})')
    expect(seg).toContain('backgroundThrottling:false')
  })
  it('读完 finally 关闭视图，且 detailTabs 不留条目、视图不附着窗口', () => {
    expect(seg).toContain('finally')
    expect(seg).toContain('view.webContents.close()')
    expect(seg).not.toContain('this.detailTabs.set(')
    expect(seg).not.toContain('attachView')
  })
  it('店铺浏览器没开时仍报完整中文，不静默开页', () => {
    expect(seg).toContain("throw ebayStoreViewError('请先打开当前eBay店铺浏览器')")
  })
  it('路由判据与读取脚本一字未改：prelist 仍当场点名、脚本仍由同一函数生成', () => {
    expect(seg).toContain('const target=resolveEbayListingTarget({itemId:listingId,categoryId,publishRef})')
    expect(seg).toContain("if(target.kind==='prelist')throw new Error(`读取刊登规则前还缺开页载体：${target.note}`)")
    expect(seg).toContain('const script=this.buildInspectRequirementsScript()')
  })
  it('主进程读取 IPC 仍走同一个函数，并把该产品自己的 publishRef 传进去（不再每次另开空白 AddItem）', () => {
    expect(main).toContain('const requirements=await workspace.inspectEbayListingRequirements(`ebay:${storeId}`,listingId,title,categoryId,tracked?.publishRef??null)')
  })
})
