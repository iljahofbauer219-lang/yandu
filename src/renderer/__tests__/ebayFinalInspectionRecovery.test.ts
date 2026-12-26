/**
 * 最终图集检查「确认态已过仍被推回图片优化」根因守卫：
 * 按钮显示「✓ 已确认所有最终图片 · 点击撤销」即视为图片优化已过——检查未返回只提示、绝不阻断存入、
 * 绝不渲染跳回图片优化的按钮；人工确认豁免未通过/待人工确认，四类未确认/图集为空/死链照旧拦。
 * 检查结果丢失（被取消或失败）后必须能自动补跑、也能手动重试，错误必须是完整中文。
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')

const blockersSlice = () => {
  const start = app.indexOf('const pricingImageStageBlockers=[')
  return app.slice(start, app.indexOf('const pricingSaveBlockers=[', start))
}
const runnerSlice = () => {
  const start = app.indexOf('const runFinalImageInspectionNow=async()=>{')
  return app.slice(start, start + 700)
}
const healSlice = () => {
  const start = app.indexOf('const finalImageHealRef=useRef(')
  return app.slice(start, start + 900)
}
const footerSlice = () => {
  const end = app.indexOf('按当前核算售价与最终图集存入优品仓库')
  return app.slice(Math.max(0, end - 1500), end)
}

describe('售价设定 · 确认态已过不再被推回图片优化', () => {
  it('真需要回图片优化的项单独成清单，检查未返回不混入', () => {
    expect(app).toContain('const pricingImageStageBlockers=[')
    const slice = blockersSlice()
    expect(slice).toContain("!imageAdoptionComplete?`四类图片仅确认 ${acceptedImagePurposes.length}/${ebayImagePurposes.length} 类")
    expect(app).toContain('const pricingFinalImageIssues=resolveFinalImageInspectionIssues(imageAdoptionComplete,finalImageInspection)')
    expect(slice).toContain('pricingFinalImageIssues.blocked?')
    expect(slice).toContain('pricingFinalImageIssues.review?')
    expect(slice).toContain('deadFinalPositions.length?')
  })

  it('确认态已达成时「正在检查／尚未返回」不进保存阻断清单', () => {
    expect(app).toContain('...(imageAdoptionComplete?[]:[')
    expect(app).toContain("finalImageChecking?'最终图集正在自动检查':''")
    expect(app).toContain("!finalImageChecking&&!finalImageInspection?'最终图集检查尚未返回':''")
  })

  it('跳回图片优化的按钮只在真需要回图片优化时渲染', () => {
    expect(footerSlice()).toContain('pricingImageStageBlockers.length?<button type="button"')
    expect(footerSlice()).not.toContain('pricingImageBlockers.length?<button type="button"')
  })

  it('页脚给就地重试入口，不逼用户回图片优化', () => {
    expect(app).toContain('const runFinalImageInspectionNow=async()=>{')
    expect(footerSlice()).toContain('立即重新检查最终图集')
    expect(footerSlice()).toContain('onClick={()=>void runFinalImageInspectionNow()}')
  })

  it('手动重试直连主进程检查并回写报告', () => {
    const runner = runnerSlice()
    expect(runner).toContain('window.desktop.ebay.inspectFinalImages(finalImageUrls)')
    expect(runner).toContain('setFinalImageInspection(')
    expect(runner).toContain('setFinalImageChecking(true)')
    expect(runner).toContain('setFinalImageChecking(false)')
  })

  it('检查失败留完整中文错误且不吞掉重试入口', () => {
    expect(app).toContain("const [finalImageCheckError,setFinalImageCheckError]=useState('')")
    expect(runnerSlice()).toContain('setFinalImageCheckError(readableError(reason,')
    expect(app).toContain('最终图片自动检查失败')
  })

  it('报告缺失且图集非空时自动补跑，补跑有次数上限防死循环', () => {
    expect(app).toContain('const finalImageHealRef=useRef(')
    const heal = healSlice()
    expect(heal).toContain('if(finalImageHealRef.current.count>=2)return')
    expect(heal).toContain('void runFinalImageInspectionNow()')
  })

  it('确认态已达成时图片环节页脚不再说「正在自动检查最终图集」', () => {
    expect(app).toContain('最终图集已确认，检查结果稍后回填，可进入视频生成')
  })
})
