import sanitizeHtml from 'sanitize-html'

export function cleanContentHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      'p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'u', 'a', 'blockquote',
      'br', 'hr', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'code', 'pre', 'span',
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt', 'title', 'width', 'height'],
      td: ['colspan', 'rowspan'],
      th: ['colspan', 'rowspan'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: {
      a: (_tagName, attribs) => {
        const href = attribs.href ?? ''
        const safe = /^https?:\/\//i.test(href) || href.startsWith('mailto:')
        const cleanAttribs: Record<string, string> = safe
          ? { href, target: '_blank', rel: 'noopener noreferrer nofollow' }
          : {}
        return { tagName: 'a', attribs: cleanAttribs }
      },
    },
  })
}
