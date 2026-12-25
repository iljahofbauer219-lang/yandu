import { DEV_RULE_REGISTRY } from '../shared/devRules'

export interface DevRuleModalProps {
  open: boolean
  pageKey: string | null
  pageLabel: string
  content: string
  savedContent: string
  loading: boolean
  saving: boolean
  error: string
  onChange: (value: string) => void
  onSave: () => void
  onReload: () => void
  onClose: () => void
}

export default function DevRuleModal({ open, pageKey, pageLabel, content, savedContent, loading, saving, error, onChange, onSave, onReload, onClose }: DevRuleModalProps) {
  if (!open) return null
  const entry = pageKey ? DEV_RULE_REGISTRY[pageKey] : undefined
  const relativePath = entry?.relativePath ?? (pageKey ? `docs/dev-rules/${pageKey}.md` : '')
  const dirty = content !== savedContent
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
        {!pageKey ? (
          <div className="dev-rule-unconfigured">
            <b>本页暂未配置开发规则</b>
            <p>当前页面还没有对应规则映射。可先切到「AI跨境 → eBay平台 → AI优化 → 标题优化」查看示范；需要为其它页面建立规则时，告诉 AI 页面名称与规则文件即可接入。</p>
          </div>
        ) : (
          <>
            <div className="dev-rule-modal-hint">AI 修改本页功能前必须先阅读并遵守本文件；保存即写入仓库文件（提交 git 由你另行下令）。</div>
            {loading ? <p className="dev-rule-loading">正在读取规则内容…</p> : (
              <textarea
                className="dev-rule-editor"
                value={content}
                onChange={event => onChange(event.target.value)}
                spellCheck={false}
                rows={24}
                placeholder="在此填写本页的流程框架、事实源、门禁与禁止事项规则…"
              />
            )}
            {error ? <p className="dev-rule-error" role="alert">{error}</p> : null}
            <footer className="dev-rule-modal-footer">
              <span className="dev-rule-dirty-state">{saving ? '正在保存…' : dirty ? '有未保存修改' : '已是最新保存内容'}</span>
              <div className="dev-rule-footer-actions">
                <button type="button" onClick={onReload} disabled={loading || saving}>重新读取</button>
                <button type="button" className="primary" onClick={onSave} disabled={loading || saving || !dirty}>{saving ? '保存中…' : '保存规则'}</button>
                <button type="button" onClick={onClose}>关闭</button>
              </div>
            </footer>
          </>
        )}
      </section>
    </div>
  )
}
