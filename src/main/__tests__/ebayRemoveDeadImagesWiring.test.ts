/**
 * 失效图剔除接线守卫（main.ts / preload.ts / global.d.ts / App.tsx）：
 * 只有上游明确答复地址失效（403/404/410）才允许删引用；渲染端必须把失效原图剔除出最终图集并点名。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const main = readFileSync(path.resolve(__dirname, '../main.ts'), 'utf8')
const preload = readFileSync(path.resolve(__dirname, '../../preload/preload.ts'), 'utf8')
const globals = readFileSync(path.resolve(__dirname, '../../renderer/global.d.ts'), 'utf8')
const app = readFileSync(path.resolve(__dirname, '../../renderer/App.tsx'), 'utf8')

describe('失效图剔除接线', () => {
  it('主进程先逐张复检，只删明确失效的地址', () => {
    expect(main).toContain("import { isDefinitelyDeadImage } from '../shared/ebayDeadImage'")
    expect(main).toContain("ipcMain.handle('ebay:images:remove-unrecoverable'")
    expect(main).toContain('const unconfirmed=inspected.filter(item=>!isDefinitelyDeadImage(item.image)).map(item=>item.url)')
    expect(main).toContain('if(unconfirmed.length)throw new Error(')
    expect(main).toContain('database.removeEbayImageReferences(unique)')
  })

  it('预加载与渲染端类型同源', () => {
    expect(preload).toContain("removeUnrecoverableImages: (imageUrls:string[]):Promise<{drafts:number;products:number;removed:string[]}> => ipcRenderer.invoke('ebay:images:remove-unrecoverable',imageUrls)")
    expect(globals).toContain('removeUnrecoverableImages(imageUrls:string[]):Promise<{drafts:number;products:number;removed:string[]}>')
  })

  it('渲染端剔除失效原图、点名门禁并给出可点动作', () => {
    expect(app).toContain('if(deadSourceUrlSet.has(url))return false')
    expect(app).toContain('const deadFinalPositions=finalImageUrls.map((url,index)=>deadSourceUrlSet.has(url)?index+1:0).filter(Boolean)')
    expect(app).toContain('从图集中移除这')
    expect(app).toContain('window.desktop.ebay.removeUnrecoverableImages(deadSourceUrlsInListing)')
  })
})
