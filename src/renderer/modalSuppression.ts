const MODAL_SELECTOR = '[role="dialog"], [aria-modal="true"], [class*="-backdrop"]'
const NON_MODAL_BACKDROP_CLASSES = ['titlebar-menu-backdrop']

function isVisibleInTree(el: Element): boolean {
  const win = el.ownerDocument?.defaultView
  let current: Element | null = el
  while (current) {
    if (current.hasAttribute('hidden')) return false
    if (win) {
      const style = win.getComputedStyle(current)
      if (style.display === 'none' || style.visibility === 'hidden') return false
    }
    current = current.parentElement
  }
  return true
}

export function findVisibleModalElements(root: ParentNode): Element[] {
  return Array.from(root.querySelectorAll(MODAL_SELECTOR)).filter(el => {
    for (const cls of NON_MODAL_BACKDROP_CLASSES) {
      if (el.classList.contains(cls)) return false
    }
    return isVisibleInTree(el)
  })
}

export function installModalBrowserSuppression(doc: Document, sync: (token: string, suppressed: boolean) => void): () => void {
  const tokens = new Map<Element, string>()
  let activeIds = new Set<string>()
  let seq = 0
  let scheduled = false

  const refresh = () => {
    const nextIds = new Set<string>()
    const seen = new Set<Element>()
    for (const el of findVisibleModalElements(doc)) {
      seen.add(el)
      let token = tokens.get(el)
      if (!token) {
        token = `modal-${Date.now().toString(36)}-${++seq}`
        tokens.set(el, token)
      }
      nextIds.add(token)
    }
    for (const key of Array.from(tokens.keys())) {
      if (!seen.has(key)) tokens.delete(key)
    }
    for (const id of nextIds) {
      if (!activeIds.has(id)) sync(id, true)
    }
    for (const id of activeIds) {
      if (!nextIds.has(id)) sync(id, false)
    }
    activeIds = nextIds
  }

  const schedule = () => {
    if (scheduled) return
    scheduled = true
    setTimeout(() => {
      scheduled = false
      refresh()
    }, 0)
  }

  refresh()
  const observer = new MutationObserver(schedule)
  observer.observe(doc.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'role', 'aria-modal']
  })

  return () => {
    observer.disconnect()
    for (const id of activeIds) sync(id, false)
    activeIds = new Set()
    tokens.clear()
  }
}
