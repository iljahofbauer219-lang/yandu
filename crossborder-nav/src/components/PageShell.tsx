import type { ReactNode } from 'react'
import { TOP_NAV } from '../data/_topNav'
import { FOOTER } from '../data/_footer'
import { TopNav } from './TopNav'
import { SiteFooter } from './SiteFooter'

interface Props {
  base: string
  title: string
  subtitle: string
  activeKey?: string
  crumb?: string
  onBack: () => void
  onOpenTools: () => void
  onNavigate: (key: string) => void
  children: ReactNode
}

export function PageShell({ base, title, subtitle, activeKey, crumb, onBack, onOpenTools, onNavigate, children }: Props) {
  return (
    <div className="app yd">
      <TopNav
        items={TOP_NAV}
        base={base}
        activeKey={activeKey}
        onOpenTools={onOpenTools}
        onHome={onBack}
        onNavigate={onNavigate}
      />
      <section className="yd-hero yd-subhero">
        <div className="yd-subhero-inner">
          <nav className="yd-crumb" aria-label="面包屑">
            <a href={base} onClick={(e) => { e.preventDefault(); onBack() }}>首页</a>
            <span aria-hidden="true">/</span>
            <b>{crumb || title}</b>
          </nav>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
      </section>
      <main className="yd-main">{children}</main>
      <SiteFooter footer={FOOTER} />
    </div>
  )
}
