import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { versionBaselineSuffix } from '../../shared/versionBadge'

const formatStampLocal = (s: string) => s
const renderChip = (mainStamp: { version: string; builtAt: string; installedVersion: string; installedBuiltAt: string; hot: boolean }) =>
  renderToStaticMarkup(
    React.createElement(
      'span',
      {
        className: mainStamp.version !== mainStamp.installedVersion ? 'version-chip version-chip--mismatch' : 'version-chip',
        title: `运行构建 v${mainStamp.version}${mainStamp.hot ? '（热更）' : '（内置）'} · ${formatStampLocal(mainStamp.builtAt)}｜安装基线 v${mainStamp.installedVersion}${mainStamp.installedBuiltAt ? ` · ${formatStampLocal(mainStamp.installedBuiltAt)}` : ''}`
      },
      `v${mainStamp.version}`,
      versionBaselineSuffix(mainStamp.version, mainStamp.installedVersion)
    )
  )

const app = fs.readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')
const css = fs.readFileSync(path.resolve(__dirname, '../styles.css'), 'utf8')
const left = (() => {
  const start = app.indexOf('<div className="app-titlebar-left">')
  return app.slice(start, app.indexOf('<div className="app-titlebar-actions">', start))
})()

describe('顶栏版本徽标不一致可见区分', () => {
  it('徽标可见文本包含 versionBaselineSuffix，不只藏在 hover title', () => {
    const chipStart = left.indexOf('className={mainStamp.version !== mainStamp.installedVersion')
    expect(chipStart).toBeGreaterThanOrEqual(0)
    const chipEnd = left.indexOf('</span>', chipStart)
    const chip = left.slice(chipStart, chipEnd)
    expect(chip).toContain('v{mainStamp.version}')
    expect(chip).toContain('versionBaselineSuffix(mainStamp.version, mainStamp.installedVersion)')
    expect(chip).toContain('version-chip--mismatch')
  })

  it('不一致高亮样式不被默认 max-width 省略号截断', () => {
    expect(css).toContain('.version-chip--mismatch')
    const rule = css.slice(css.indexOf('.version-chip--mismatch'))
    expect(rule.slice(0, rule.indexOf('}'))).toContain('max-width: none')
  })

  it('React 实际渲染：一致时只输出 v1.0.42 普通徽标，不一致时正文直接输出基线提示与高亮类', () => {
    const sameHtml = renderChip({ version: '1.0.42', builtAt: 't', installedVersion: '1.0.42', installedBuiltAt: 't', hot: false })
    expect(sameHtml).toContain('class="version-chip"')
    expect(sameHtml).toContain('>v1.0.42</span>')
    const mismatchHtml = renderChip({ version: '1.0.43', builtAt: 't', installedVersion: '1.0.42', installedBuiltAt: 't', hot: true })
    expect(mismatchHtml).toContain('version-chip version-chip--mismatch')
    expect(mismatchHtml).toContain('>v1.0.43（基线v1.0.42）</span>')
  })
})
