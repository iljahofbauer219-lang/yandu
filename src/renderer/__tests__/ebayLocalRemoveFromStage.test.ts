import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-12-14 截图）：本地产品卡上的「删除本地」会弹「确定删除这个本地产品及全部历史快照和本地图片吗？」，
 * 用户不需要该功能；改为「移除入选」——只把这个产品从本地产品环节移出，历史快照与本地图片一律保留，不弹确认框。
 * 打回优品/AI优化落优品/草稿自愈等既有链路的破坏性删除保持不变。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
const preload = readFileSync(path.resolve(process.cwd(), 'src/preload/preload.ts'), 'utf8')
const types = readFileSync(path.resolve(process.cwd(), 'src/renderer/global.d.ts'), 'utf8')

describe('本地产品「移除入选」· 渲染层', () => {
  it('按钮文案改为移除入选，旧删除文案与确认弹窗彻底消失', () => {
    const actions = app.split('ebay-local-card-actions')[1]?.split('</div>')[0] ?? ''
    expect(actions).not.toBe('')
    expect(actions).toContain("'移除入选'")
    expect(actions).toContain("'移除中…'")
    expect(actions).not.toContain('删除中…')
    expect(app).not.toContain('删除本地')
    expect(app).not.toContain('确定删除这个本地产品及全部历史快照和本地图片吗')
    expect(app).not.toContain('const removeLocalProduct=async(product:EbayLocalProduct)')
  })
  it('移除处理函数不弹确认框、走移出环节 IPC 并给中文结果提示', () => {
    const handler = app.split('const removeLocalFromStage=async')[1]?.split('\n')[0] ?? ''
    expect(handler).not.toBe('')
    expect(handler).not.toContain('window.confirm')
    expect(handler).toContain('window.desktop.ebay.removeLocalProductFromStage(product.id)')
    expect(handler).toContain('移出本地产品')
    expect(handler).toContain('历史快照与本地图片均保留')
  })
  it('卡片按钮接新处理函数且进行中态用新 busy 键', () => {
    expect(app).toContain('onClick={()=>void removeLocalFromStage(product)}')
    expect(app).toContain('remove-local-stage:${product.id}')
  })
})

describe('本地产品「移除入选」· 主进程与契约', () => {
  it('新增移出环节 IPC，且该链路不删本地图片目录', () => {
    expect(main).toContain("ipcMain.handle('ebay:local-products:remove-from-stage'")
    const fn = main.match(/function removeEbayLocalProductFromStage\([\s\S]*?\n\}/)![0]
    expect(fn).toContain('database.removeEbayLocalProductFromStage(localProductId)')
    expect(fn).not.toContain('fs.rmSync')
  })
  it('破坏性删除函数原样保留给打回优品等既有链路', () => {
    const fn = main.match(/function removeEbayLocalProduct\([\s\S]*?\n\}/)![0]
    expect(fn).toContain('fs.rmSync')
    expect(main).toContain("ipcMain.handle('ebay:local-products:remove'")
  })
  it('preload 与渲染层类型声明同步新入口', () => {
    expect(preload).toContain("removeLocalProductFromStage: (localProductId:string):Promise<boolean> => ipcRenderer.invoke('ebay:local-products:remove-from-stage',localProductId)")
    expect(types).toContain('removeLocalProductFromStage(localProductId:string):Promise<boolean>')
  })
})
