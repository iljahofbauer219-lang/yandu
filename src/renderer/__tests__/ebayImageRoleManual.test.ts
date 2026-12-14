import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-12-14/15）：「① 产品原图」标识只显示主图/细节，查因结论是自动角色识别没成功——
 * ①「正在自动识别…」提示永不清除、②失败完全静默（.catch(()=>undefined)）、③面板没有人工改角色入口。
 * 本轮修这三处：失败/空结果/0 张应用都给完整中文说明＋动作按钮；标识胶囊可点开角色选择，手动改完写
 * curation 与 touched（touched 此前只有读、没有写，等于「手动改过不被覆盖」的保护是空的）。
 * 纯渲染层改动：不动生成链路、不改角色口径、不改图片尺寸与网格列数。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const panel = readFileSync(path.resolve(process.cwd(), 'src/renderer/EbayImageStagePanel.tsx'), 'utf8')
const css = readFileSync(path.resolve(process.cwd(), 'src/renderer/ebay-image-stage-panel.css'), 'utf8')
const count = (source: string, needle: string) => source.split(needle).length - 1
const roleBlockStart = app.indexOf('const applyImageRoleSuggestions=')
const roleBlockEnd = app.indexOf('// 手动采纳的草稿地址')
const roleBlock = roleBlockStart >= 0 && roleBlockEnd > roleBlockStart ? app.slice(roleBlockStart, roleBlockEnd) : ''
const pickerRule = css.match(/\.ebay-stage-role-picker\{[^}]*\}/)?.[0] || ''
const pickerButtonRule = css.match(/\.ebay-stage-role-picker button\{[^}]*\}/)?.[0] || ''

describe('自动角色识别失败可见', () => {
  it('守卫锚点存在（角色识别代码块可定位）', () => {
    expect(roleBlockStart).toBeGreaterThan(-1)
    expect(roleBlockEnd).toBeGreaterThan(roleBlockStart)
  })
  it('空结果与 0 张应用都给完整中文说明，不再静默 return', () => {
    expect(roleBlock).toContain('自动识别图片分类未完成：识别服务没有返回任何可用分类。原图分类保持不变，你可以点图片下方的标识手动标注。')
    expect(roleBlock).toContain('自动识别已完成，但没有需要更新的分类（识别结果与现有分类一致）。需要调整时，点图片下方的标识手动标注。')
  })
  it('抛错不再吞掉：catch 接原因并走中文说明', () => {
    expect(roleBlock).toContain('.catch(reason=>{')
    expect(roleBlock).not.toContain('.catch(()=>undefined)')
    expect(roleBlock).toContain('reportRoleRecognitionIssue(`自动识别图片分类未完成：${describeEbayImageRoleRecognitionError(reason)}。原图分类保持不变，你可以点图片下方的标识手动标注。`)')
  })
  it('「正在自动识别…」不会悬挂：用户已手动标注或组件卸载都会清掉', () => {
    expect(roleBlock).toContain("const clearIdentifyingNotice=()=>setNotice(current=>current===identifyingNotice?'':current)")
    expect(roleBlock).toContain('if(readEbayImageSourceTouched(selectedListing.listingId).size){clearIdentifyingNotice();return}')
    expect(count(roleBlock, 'if(readEbayImageSourceTouched(selectedListing.listingId).size){clearIdentifyingNotice();return}')).toBe(2)
    expect(roleBlock).toContain('return()=>{cancelled=true;clearIdentifyingNotice()}')
  })
  it('失败原因一律中文化，不外显英文异常串', () => {
    expect(app).toContain('function describeEbayImageRoleRecognitionError(reason:unknown):string')
    expect(app).toContain("if(/abort|timeout|timed out/i.test(raw))return '识别服务超过 90 秒没有返回结果'")
    expect(app).toContain("return /[\\u4e00-\\u9fa5]/.test(detail)?detail:'识别服务返回了无法识别的错误'")
  })
  it('提示带动作按钮：AI 优化侧栏提示条能点「去手动标注」（线上发布页签提示条不动）', () => {
    expect(app).toContain("setNoticeAction({label:'去手动标注'")
    expect(app).toContain("document.querySelector<HTMLElement>('.ebay-stage-source-grid')?.scrollIntoView({behavior:'smooth',block:'center'})")
    expect(count(app, 'noticeAction&&noticeActionFor===notice')).toBe(1)
    expect(app).toContain('{notice&&!ebayFixedPresetOpen&&<div className="ebay-success-notice">{notice}{noticeAction&&noticeActionFor===notice&&')
  })
})

describe('人工改角色入口', () => {
  it('touched 补上写入方：手动改完自动识别不再覆盖', () => {
    expect(app).toContain('function saveEbayImageSourceTouched(listingId:string,urls:Set<string>)')
    expect(app).toContain('touched.add(url)')
    expect(app).toContain('saveEbayImageSourceTouched(selectedListing.listingId,touched)')
  })
  it('首图锁定主图、不提供「不使用」，改完写回 curation 并给中文提示', () => {
    expect(app).toContain('const setImageSourceRoleManually=(url:string,role:EbayImageSourceRole)=>{')
    expect(app).toContain("if(!selectedListing||!ebayImageSourceRoles.includes(role)||role==='UNUSED')return")
    expect(app).toContain('if(selectedSourceImages.indexOf(url)<=0)return')
    expect(app).toContain('setImageSourceCuration(next)')
    expect(app).toContain('已把 1 张原图改为「${ebayImageSourceRoleLabels[role]}」，自动识别不会再覆盖这张图。')
  })
  it('面板拿到角色选项（9 种、不含「不使用」）与改角色回调', () => {
    expect(app).toContain("sourceRoleOptions={ebayImageSourceRoles.filter(role=>role!=='UNUSED').map(role=>({value:role,label:ebayImageSourceRoleLabels[role]}))}")
    expect(app).toContain('onChangeSourceRole={(url,role)=>setImageSourceRoleManually(url,role as EbayImageSourceRole)}')
  })
  it('胶囊可点开角色选择：首图不可点，只展开当前那一处，选中即回调并收起', () => {
    expect(panel).toContain('const [rolePickerKey,setRolePickerKey]=useState<string|null>(null)')
    expect(panel).toContain('const roleEditable=(index:number)=>Boolean(props.onChangeSourceRole&&props.sourceRoleOptions?.length)&&index!==0')
    expect(count(panel, "{...sourceLabelProps('source',url,index)}")).toBe(1)
    expect(count(panel, "{...sourceLabelProps('triage',url,index)}")).toBe(1)
    expect(count(panel, "{renderRolePicker('source',url,index)}")).toBe(1)
    expect(count(panel, "{renderRolePicker('triage',url,index)}")).toBe(1)
    expect(panel).toContain('rolePickerKey===`${scope}:${url}`')
    expect(panel).toContain('props.onChangeSourceRole?.(url,option.value)')
    expect(panel).toContain("if(event.key==='Escape')setRolePickerKey(null)")
  })
  it('角色选择是浮层：错在缩略图下方、不撑高格子，只用主题 token', () => {
    expect(css).toContain('.ebay-stage-source-item .ebay-stage-source-label[role="button"]{cursor:pointer}')
    expect(css).toContain('.ebay-stage-source-item:has(.ebay-stage-role-picker){overflow:visible;z-index:40}')
    expect(pickerRule).toContain('position:absolute')
    expect(pickerRule).toContain('top:calc(100% + 4px)')
    expect(pickerRule).toContain('var(--')
    expect(pickerRule).not.toMatch(/#[0-9a-f]{3,6}/i)
    expect(pickerButtonRule).toContain('var(--')
    expect(pickerButtonRule).not.toMatch(/#[0-9a-f]{3,6}/i)
  })
  it('不改既有标识口径：两处标识类名与文案表达式原样保留', () => {
    expect(count(panel, "className={`ebay-stage-source-label${props.sourceRoles[index]==='HERO'?' is-hero':''}`}")).toBe(2)
    expect(count(panel, '{props.sourceLabels[index] || `原图 ${index + 1}`}')).toBe(2)
  })
})
