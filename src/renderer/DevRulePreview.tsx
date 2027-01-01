import { Children, isValidElement, useEffect, useState, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

type MermaidApi = typeof import('mermaid').default

let mermaidApiPromise: Promise<MermaidApi> | null = null
let instanceSeq = 0

const loadMermaid = (): Promise<MermaidApi> => {
  if (!mermaidApiPromise) {
    mermaidApiPromise = import('mermaid').then(mod => {
      const mermaid = mod.default
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'default',
        fontFamily: '"PingFang SC","Microsoft YaHei",-apple-system,sans-serif'
      })
      return mermaid
    })
  }
  return mermaidApiPromise
}

function DevRuleMermaid({ code }: { code: string }) {
  const [instanceId] = useState(() => `dev-rule-mmd-${Date.now().toString(36)}-${++instanceSeq}`)
  const [svg, setSvg] = useState('')
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setFailed(false)
    setSvg('')
    loadMermaid()
      .then(mermaid => mermaid.render(`${instanceId}-${++instanceSeq}`, code))
      .then(result => {
        if (cancelled) return
        setSvg(result.svg)
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setFailed(true)
        setLoading(false)
      })
    return () => { cancelled = true }
  }, [code, instanceId])

  return (
    <div className="dev-rule-mermaid" data-testid="dev-rule-mermaid">
      {loading ? <p className="dev-rule-mermaid-hint">正在绘制流程图…</p> : null}
      {!loading && svg ? <div className="dev-rule-mermaid-canvas" dangerouslySetInnerHTML={{ __html: svg }} /> : null}
      {failed ? (
        <>
          <p className="dev-rule-mermaid-hint error">流程图渲染失败，已显示原文，可点击「编辑本卡」检查图表语法</p>
          <pre className="dev-rule-mermaid-fallback"><code>{code}</code></pre>
        </>
      ) : null}
    </div>
  )
}

export default function DevRulePreview({ body }: { body: string }) {
  return (
    <div className="dev-rule-preview">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre({ children }) {
            const child = Children.toArray(children)[0]
            if (isValidElement<{ className?: string; children?: ReactNode }>(child)) {
              const className = child.props.className ?? ''
              if (/language-mermaid\b/.test(className)) {
                const code = String(child.props.children ?? '').replace(/\n$/, '')
                return <DevRuleMermaid code={code} />
              }
            }
            return <pre className="dev-rule-preview-pre">{children}</pre>
          },
          a({ children, href }) {
            return <span className="dev-rule-preview-link" title={href}>{children}</span>
          }
        }}
      >
        {body}
      </ReactMarkdown>
    </div>
  )
}
