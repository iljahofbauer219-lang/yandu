import { useEffect, useMemo, useState } from 'react'
import { DEV_RULE_REGISTRY, devRuleErrorMessage } from '../shared/devRules'
import { parseDevRuleSections } from '../shared/devRuleSections'
import DevRulePreview from './DevRulePreview'

export interface DevRuleModalProps {
  open: boolean
  pageKey: string | null
  pageLabel: string
  markdown: string
  loading: boolean
  error: string
  onSaveSection: (sectionIndex: number, heading: string, body: string) => Promise<void>
  onAppend: (title: string, body: string) => Promise<void>
  onOptimize: (draft: string) => Promise<string>
  onReload: () => void
  onClose: () => void
  ruleOptions?: ReadonlyArray<{ pageKey: string; label: string }>
  onPageKeyChange?: (pageKey: string) => void
}

interface CardDraft {
  heading: string
  body: string
}

const editorRows = (body: string): number => Math.min(10, Math.max(3, body.split('\n').length + 1))

export default function DevRuleModal({ open, pageKey, pageLabel, markdown, loading, error, onSaveSection, onAppend, onOptimize, onReload, onClose, ruleOptions, onPageKeyChange }: DevRuleModalProps) {
  const [drafts, setDrafts] = useState<Record<number, CardDraft>>({})
  const [savingIndex, setSavingIndex] = useState<number | null>(null)
  const [optimizingKey, setOptimizingKey] = useState<string | null>(null)
  const [newTitle, setNewTitle] = useState('')
  const [newBody, setNewBody] = useState('')
  const [addingNew, setAddingNew] = useState(false)
  const [localError, setLocalError] = useState('')
  const [editingIndices, setEditingIndices] = useState<Record<number, boolean>>({})

  useEffect(() => {
    setDrafts({})
    setEditingIndices({})
    setNewTitle('')
    setNewBody('')
    setLocalError('')
    setSavingIndex(null)
    setOptimizingKey(null)
    setAddingNew(false)
  }, [open, pageKey])

  const { sections } = useMemo(() => parseDevRuleSections(markdown), [markdown])
  if (!open) return null
  const entry = pageKey ? DEV_RULE_REGISTRY[pageKey] : undefined
  const relativePath = entry?.relativePath ?? (pageKey ? `docs/dev-rules/${pageKey}.md` : '')

  const patchDraft = (index: number, patch: Partial<CardDraft>) => {
    setDrafts(prev => {
      const base = prev[index] ?? { heading: sections[index]?.heading ?? '', body: sections[index]?.body ?? '' }
      return { ...prev, [index]: { ...base, ...patch } }
    })
  }

  const runOptimize = async (key: string, draftText: string, onDone: (optimized: string) => void) => {
    if (!draftText.trim() || optimizingKey) return
    setOptimizingKey(key)
    setLocalError('')
    try {
      const optimized = await onOptimize(draftText)
      if (!optimized.trim()) throw new Error('模型未返回有效的优化内容，请重试')
      onDone(optimized)
    } catch (reason) {
      setLocalError(`输入优化失败：${devRuleErrorMessage(reason)}`)
    } finally {
      setOptimizingKey(null)
    }
  }

  const saveCard = async (index: number, heading: string, body: string) => {
    if (savingIndex !== null || !body.trim() || !heading.trim()) {
      if (!heading.trim() || !body.trim()) setLocalError('保存规则时标题与正文均不能为空')
      return
    }
    setSavingIndex(index)
    setLocalError('')
    try {
      await onSaveSection(index, heading.trim(), body.trim())
      setDrafts(prev => {
        const next = { ...prev }
        delete next[index]
        return next
      })
      setEditingIndices(prev => {
        const next = { ...prev }
        delete next[index]
        return next
      })
    } catch (reason) {
      setLocalError(`第 ${index + 1} 条规则保存失败：${devRuleErrorMessage(reason)}`)
    } finally {
      setSavingIndex(null)
    }
  }

  const addNewRule = async () => {
    if (!newBody.trim() || addingNew || optimizingKey) return
    setAddingNew(true)
    setLocalError('')
    try {
      await onAppend(newTitle.trim(), newBody.trim())
      setNewTitle('')
      setNewBody('')
    } catch (reason) {
      setLocalError(`新增规则保存失败：${devRuleErrorMessage(reason)}`)
    } finally {
      setAddingNew(false)
    }
  }

  return (
    <div className="dev-rule-modal-backdrop" role="presentation" onClick={onClose}>
      <section className="dev-rule-modal" role="dialog" aria-modal="true" aria-label="开发规则" onClick={event => event.stopPropagation()}>
        <header className="dev-rule-modal-header">
          <div>
            <h3>开发规则</h3>
            <p>{pageLabel || '当前页面'}{relativePath ? <code>{relativePath}</code> : null}</p>
          </div>
          <button type="button" className="dev-rule-close" aria-label="关闭开发规则" onClick={onClose}>×</button>
        </header>
        {ruleOptions && ruleOptions.length > 0 && onPageKeyChange ? (
          <div className="dev-rule-scope-bar">
            <label htmlFor="dev-rule-scope-select">规则范围</label>
            <select id="dev-rule-scope-select" aria-label="规则范围" value={pageKey ?? ''} disabled={loading || savingIndex !== null} onChange={event => onPageKeyChange(event.target.value)}>
              {ruleOptions.map(option => <option key={option.pageKey} value={option.pageKey}>{option.label}</option>)}
            </select>
          </div>
        ) : null}
        {!pageKey ? (
          <div className="dev-rule-unconfigured">
            <b>本页暂未配置开发规则</b>
            <p>当前页面还没有对应规则映射。可先切到「AI跨境 → eBay平台 → AI优化 → 标题优化」查看示范；需要为其它页面建立规则时，告诉 AI 页面名称与规则文件即可接入。</p>
          </div>
        ) : (
          <>
            <div className="dev-rule-modal-hint">每个「##」章节是一张独立规则卡，默认展示排版预览；点「编辑本卡」修改正文后「保存本卡」只更新该章节。</div>
            {error ? <p className="dev-rule-error" role="alert">{error}</p> : null}
            {localError ? <p className="dev-rule-error" role="alert">{localError}</p> : null}
            <div className="dev-rule-modal-body">
              {loading ? <p className="dev-rule-loading">正在读取规则内容…</p> : (
                <>
                  {sections.length === 0 ? <p className="dev-rule-empty">当前文件还没有规则章节，可在下方「新增规则」添加第一条。</p> : null}
                  {sections.map(sec => {
                    const edited = drafts[sec.index]
                    const curHeading = edited ? edited.heading : sec.heading
                    const curBody = edited ? edited.body : sec.body
                    const dirty = curHeading !== sec.heading || curBody !== sec.body
                    const isSaving = savingIndex === sec.index
                    const isOptimizing = optimizingKey === String(sec.index)
                    const isEditing = Boolean(editingIndices[sec.index])
                    return (
                      <article key={sec.index} className={`dev-rule-card${isEditing ? ' editing' : ''}`}>
                        <header className="dev-rule-card-header">
                          <span className="dev-rule-card-badge">规则 {sec.index + 1}</span>
                          {isEditing
                            ? <input className="dev-rule-card-title" aria-label={`规则${sec.index + 1}标题`} value={curHeading} onChange={event => patchDraft(sec.index, { heading: event.target.value })} />
                            : <h4 className="dev-rule-card-view-title">{curHeading}</h4>}
                          {isEditing
                            ? <span className="dev-rule-editing-tag">编辑中</span>
                            : <button type="button" className="dev-rule-edit-toggle" onClick={() => setEditingIndices(prev => ({ ...prev, [sec.index]: true }))}>编辑本卡</button>}
                        </header>
                        {isEditing
                          ? <textarea className="dev-rule-card-editor" aria-label={`规则${sec.index + 1}内容`} rows={editorRows(curBody)} value={curBody} spellCheck={false} onChange={event => patchDraft(sec.index, { body: event.target.value })} />
                          : <DevRulePreview body={curBody} />}
                        <footer className="dev-rule-card-footer">
                          <span className="dev-rule-card-status">{isSaving ? '正在保存…' : isOptimizing ? '正在输入优化…' : dirty ? '有未保存修改' : '已保存'}</span>
                          {isEditing && (
                            <div className="dev-rule-card-actions">
                              <button type="button" onClick={() => setEditingIndices(prev => ({ ...prev, [sec.index]: false }))} disabled={isSaving}>返回预览</button>
                              <button type="button" onClick={() => void runOptimize(String(sec.index), curBody, text => patchDraft(sec.index, { heading: curHeading, body: text }))} disabled={Boolean(optimizingKey) || isSaving || !curBody.trim()}>输入优化</button>
                              <button type="button" className="primary" onClick={() => void saveCard(sec.index, curHeading, curBody)} disabled={!dirty || isSaving || savingIndex !== null || Boolean(optimizingKey)}>保存本卡</button>
                            </div>
                          )}
                        </footer>
                      </article>
                    )
                  })}
                  <section className="dev-rule-new-card" aria-label="新增规则">
                    <header className="dev-rule-card-header">
                      <span className="dev-rule-card-badge new">新增规则</span>
                      <input className="dev-rule-card-title" aria-label="新规则标题" placeholder="规则标题（可留空，添加时自动生成）" value={newTitle} onChange={event => setNewTitle(event.target.value)} />
                    </header>
                    <textarea className="dev-rule-card-editor" aria-label="新规则内容" rows={4} placeholder="输入新的规则草稿；可先点「输入优化」整理成开发模型易懂的条款，再点「添加规则」。" value={newBody} spellCheck={false} onChange={event => setNewBody(event.target.value)} />
                    <footer className="dev-rule-card-footer">
                      <span className="dev-rule-card-status">{optimizingKey === 'new' ? '正在输入优化…' : addingNew ? '正在添加…' : '添加后追加到文件末尾并立即成卡'}</span>
                      <div className="dev-rule-card-actions">
                        <button type="button" onClick={() => void runOptimize('new', newBody, text => setNewBody(text))} disabled={Boolean(optimizingKey) || addingNew || !newBody.trim()}>输入优化</button>
                        <button type="button" className="primary" onClick={() => void addNewRule()} disabled={!newBody.trim() || addingNew || Boolean(optimizingKey)}>添加规则</button>
                      </div>
                    </footer>
                  </section>
                </>
              )}
            </div>
            <footer className="dev-rule-modal-footer">
              <span className="dev-rule-dirty-state">共 {sections.length} 条规则卡 · 文件头说明固定保留</span>
              <div className="dev-rule-footer-actions">
                <button type="button" onClick={() => { setDrafts({}); setEditingIndices({}); setLocalError(''); onReload() }} disabled={loading || savingIndex !== null}>重新读取</button>
                <button type="button" onClick={onClose}>关闭</button>
              </div>
            </footer>
          </>
        )}
      </section>
    </div>
  )
}
