import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-12-15 截图红框）：图片优化「多生图片 · 请选择模型」默认选中的应是红框里的
 * Nano Banana 2（$0.03–0.045/张），现在默认落在「万相 2.7 Pro · ¥0.16/张」。
 * 本守卫只钉「默认选择」：优先取 Nano Banana 2，既有主图/白底关键词推荐与 imageModels[0] 兜底保留，
 * 用户手动改选后不被默认值回写；不动模型列表、顺序、价格文案与下拉 UI。
 */
const panel = readFileSync(path.resolve(process.cwd(), 'src/renderer/EbayImageStagePanel.tsx'), 'utf8')
const linduo = readFileSync(path.resolve(process.cwd(), 'src/main/services/LinduoImageService.ts'), 'utf8')

describe('图片优化默认生图模型', () => {
  it('默认模型 id 指向 Nano Banana 2', () => {
    expect(panel).toContain("const DEFAULT_EBAY_IMAGE_STAGE_MODEL_ID='nano-banana-2'")
  })
  it('默认推荐优先取该模型，既有主图/白底关键词兜底保留', () => {
    expect(panel).toContain('const preferred=props.imageModels.find(model=>model.id===DEFAULT_EBAY_IMAGE_STAGE_MODEL_ID)')
    expect(panel).toContain("const recommended = preferred || props.imageModels.find(model => ['主图', '白底', '保真'].some(keyword => (model.strengths || '').includes(keyword) || (model.description || '').includes(keyword))) || props.imageModels[0]")
  })
  it('用户手动改选后不被默认值回写', () => {
    expect(panel).toContain('if (modelId || !props.imageModels.length) return')
    expect(panel).toContain('<select value={modelId} onChange={event => setModelId(event.target.value)} aria-label="图片生成大模型">')
  })
  it('默认 id 在主进程模型表里真实存在，展示名与价格与红框一致', () => {
    expect(linduo).toContain("'nano-banana-2': {")
    expect(linduo).toContain("name: 'Nano Banana 2'")
    expect(linduo).toContain("costLabel: '$0.03–0.045/张'")
  })
})
