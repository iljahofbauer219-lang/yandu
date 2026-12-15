interface FooterItem { href: string; text: string }
interface FooterGroup { title: string; items: FooterItem[] }
interface Footer { groups: FooterGroup[] }

interface Props {
  footer: Footer
}

export function SiteFooter({ footer }: Props) {
  return (
    <footer className="footer">
      <div className="footer-inner">
        {footer.groups.map((g) => (
          <div key={g.title} className="footer-group footer-group-row">
            <h3 className="footer-group-title">{g.title}</h3>
            <ul className="footer-list footer-list-row">
              {g.items.map((it) => (
                <li key={it.text}>
                  <a
                    href={it.href || undefined}
                    target={it.href ? '_blank' : undefined}
                    rel={it.href ? 'noopener noreferrer' : undefined}
                  >
                    {it.text.trim()}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="footer-bottom">
        <p>
          本站为「砚都跨境」导航聚合页 · 数据来源于 amz123.com · 本地化部署仅供内部使用
        </p>
      </div>
    </footer>
  )
}
