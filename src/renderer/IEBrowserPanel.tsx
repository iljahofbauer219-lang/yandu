// IE浏览：独立浏览器工作区
// 复用共享 web BrowserView 机制（与 eBay 平台、采集工作台、标题优化页同源），
// 提供地址栏、采集插件、Qwen-MT 翻译、多标签四大能力，**不依赖** eBay 平台店铺会话（activeStore）。
// 设计原则：
// - 与 EbayPlatformWorkspace 的浏览器区域共享 IPC 协议（window.desktop.browser.*）与 CSS 类名（ebay-browser-*）
// - 默认页 = 独立部署的“砚都跨境导航”站点（http://114.55.149.192/nav/），作为 IE 浏览页的起始页
// - 关闭所有标签后自动重建一个 about:blank 占位标签，避免 slot 消失/页面变空白
// - 采集插件在 IE浏览 中**只读模式**（开启/识别/选取），不接 confirm 流程（提示用户到 eBay 平台完成）
// - 翻译范围 = 任何网页（不限制域名）
import { FormEvent, useEffect, useRef, useState } from 'react'
import type { BrowserState, BrowserTab, BrowserTranslationMode, EbayCollectedProduct } from '../shared/contracts'
import { useBrowserFullscreenBounds, useBrowserSurfaceRegistration, type BrowserSurface } from './BrowserFullscreen'
import { activeTabIdOf } from './pageKeepAlive'
import { addressAfterPush } from './addressDraft'
import { usePageRefresh } from './pageRefresh'
import { describeTranslateError } from './translateError'

const initialAddress = ''

// IE 浏览页：
// - 「首次自动打开默认 nav 站点」逻辑已迁移到主进程 BrowserWorkspace.openDefaultNavIfNeeded()，
//   避免 React StrictMode 双调用 + App.tsx IIFE 路由 remount 导致 renderer 端 useEffect 重跑问题。
// - 本组件只负责：tab 订阅渲染、地址栏、采集插件、翻译、主动关闭兜底。

export function isNavPortalUrl(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl)
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.hostname !== '114.55.149.192' || url.port) return false
    return url.pathname === '/nav' || url.pathname.startsWith('/nav/')
  } catch {
    return false
  }
}

export function IEBrowserPanel({active,browserFullscreen,onBrowserSurface,onDevRuleTabChange}:{active:boolean;browserFullscreen:boolean;onBrowserSurface: (next: BrowserSurface | null) => void;onDevRuleTabChange?: (subTab: string | null) => void }) {
  const [browserState, setBrowserState] = useState<BrowserState | null>(null)
  const [tabs, setTabs] = useState<BrowserTab[]>([])
  const [address, setAddress] = useState(initialAddress)
  const [pluginActive, setPluginActive] = useState(false)
  const [pluginRecognized, setPluginRecognized] = useState(0)
  const [pluginSelected, setPluginSelected] = useState(0)
  const [pluginProducts, setPluginProducts] = useState<EbayCollectedProduct[]>([])
  const [translationActive, setTranslationActive] = useState(false)
  const [translationMode, setTranslationMode] = useState<BrowserTranslationMode>('BILINGUAL')
  const [translationCount, setTranslationCount] = useState(0)
  const [translationMenuOpen, setTranslationMenuOpen] = useState(false)
  const [translating, setTranslating] = useState(false)
  const slotRef = useRef<HTMLDivElement>(null)
  const translationRunningRef = useRef(false)
  // 记录上一次 tabs 数量：用于区分「用户主动关闭最后一个 tab」与「remount 初始为空」，
  // 避免切回 IE 浏览时（remount 触发 onTabs 订阅补齐前）兜底逻辑误建一个 about:blank。
  const prevTabsLengthRef = useRef(0)
  // 本页自己的页签 id：切走期间主进程不再推送页签事件，切回来只能凭这个记住的 id 点名要回上次那一枚，
  // 否则按平台名附着会拿到 IE 的默认首页页签，用户正看着的内容被换掉。
  const ownTabIdRef = useRef<string | null>(null)
  // 地址栏跟随基准：用户敲了还没回车的网址是草稿，状态推送不得覆盖（见 addressDraft）
  const addressPushedUrlRef = useRef<string | null>(null)

  useEffect(() => {
    // 栏目保活后本页切走不再卸载：隐藏期间视图归当前可见栏目，事件订阅与轮询都要停歇。
    if (!active) return
    const unsubscribe = window.desktop.browser.onState((next) => {
      if (next.platform === 'ie') {
        setBrowserState(next)
        const basis = addressPushedUrlRef.current
        addressPushedUrlRef.current = next.url
        setAddress(prev => addressAfterPush(prev, basis, next.url))
      }
    })
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe()
    }
  }, [active])

  useEffect(() => {
    if (!active) return
    const unsubscribe = window.desktop.browser.onTabs((next) => {
      const mine = next.filter((tab) => tab.platform === 'ie' && !tab.scopeId)
      setTabs(mine)
      const tabId = activeTabIdOf(mine)
      if (tabId) ownTabIdRef.current = tabId
    })
    // 自愈：订阅完成后请主进程确保通用 web tab 存在（没有则建默认 nav 站点，已有则补推一次快照）。
    // 覆盖冷启动钩子失效、以及用户把 IE 页签全部关掉的场景；
    // 主进程 openDefaultNavIfNeeded 幂等 + 并发去重，StrictMode 双 mount 不会重复建 tab。
    void window.desktop.browser.ensureDefaultNav()
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe()
    }
  }, [active])

  // 顶栏「刷新」：重读本页浏览状态与页签快照（ensureDefaultNav 幂等补推 onTabs），
  // 不 reload 内嵌网页、不覆盖地址栏草稿（addressAfterPush）、失败静默。
  const refreshPageData = async () => {
    try {
      const next = await window.desktop.browser.getState('ie')
      if (next && next.platform === 'ie') {
        setBrowserState(next)
        const basis = addressPushedUrlRef.current
        addressPushedUrlRef.current = next.url
        setAddress(prev => addressAfterPush(prev, basis, next.url))
      }
    } catch { /* 尚无 ie 页签时静默 */ }
    await window.desktop.browser.ensureDefaultNav().catch(() => undefined)
  }
  usePageRefresh(refreshPageData)

  useEffect(() => {
    if (!active || !pluginActive) return
    const refresh = () => {
      void window.desktop.browser
        .ebayPluginState()
        .then((state) => {
          setPluginActive(state.active)
          setPluginRecognized(state.recognizedCount)
          setPluginSelected(state.selectedCount)
          setPluginProducts(state.products)
        })
        .catch(() => undefined)
    }
    refresh()
    const timer = window.setInterval(refresh, 700)
    return () => window.clearInterval(timer)
  }, [active, pluginActive])

  useEffect(() => {
    if (!active || !translationActive) return
    const timer = window.setInterval(() => {
      void translatePage(translationMode, true)
    }, 5000)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, translationActive, translationMode])

  useEffect(() => {
    if (!active) return
    // 依赖 tabs.length：slot 只在存在 web 标签页时才挂载。
    // 首次进页面 tabs 为空，slot 不渲染，不出现「正在打开网页…」placeholder；
    // 用户点击导航卡片或地址栏提交后 tabs 增加，slot 才出现并填充 WebContentsView。
    const update = () => {
      const rect = slotRef.current?.getBoundingClientRect()
      // 隐藏栏目里 slot 宽度为 0，此时上报会把可见栏目的视图缩成主进程允许的最小尺寸。
      if (rect && rect.width > 0) void window.desktop.browser.setBounds({ x: rect.x, y: rect.y, width: rect.width, height: rect.height })
    }
    update()
    // 通知 BrowserWorkspace：用户进入 web 浏览器区域，触发 attachView。
    // 必须在 update() 之后调用，否则 attachView 拿不到有效 bounds。
    // 冷启动瞬间 tab 可能尚未建成，get('ie') 会抛“通用网页标签不存在”——
    // 此处容忍失败，ensureDefaultNav 建成 tab 后 tabs.length 变化会重跑本 effect 再 show。
    void window.desktop.browser.show('ie', ownTabIdRef.current).catch(() => undefined)
    const observer = new ResizeObserver(update)
    if (slotRef.current) observer.observe(slotRef.current)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [active, tabs.length])
  // 顶栏「全屏」在本页可见期间接管本页浏览器
  useBrowserSurfaceRegistration(active ? 'ie' : null, onBrowserSurface)
  useBrowserFullscreenBounds(slotRef, active && tabs.length > 0, browserFullscreen)

  const activeBrowserUrl = browserState?.platform === 'ie' ? browserState.url : ''
  useEffect(() => {
    onDevRuleTabChange?.(active && isNavPortalUrl(activeBrowserUrl) ? 'nav-portal' : null)
  }, [active, activeBrowserUrl, onDevRuleTabChange])
  useEffect(() => () => { onDevRuleTabChange?.(null) }, [onDevRuleTabChange])

  const navigate = async (event: FormEvent) => {
    event.preventDefault()
    const raw = address.trim()
    if (!raw) return
    let target: URL
    try {
      target = new URL(raw.startsWith('http') ? raw : `https://${raw}`)
    } catch {
      return
    }
    try {
      // 首次访问：当前没有 web 标签页时自动建一个，避免 navigate 抛 “通用网页标签不存在”
      if (tabs.length === 0) {
        await window.desktop.browser.newTab('ie')
        // 等待主进程 emit 推送新 tab（跨 IPC + React 渲染需要几十毫秒）
        await new Promise((resolve) => window.setTimeout(resolve, 120))
      }
      // 强制调一次 show('ie')：确保 attachView 被触发，把 view 实际加进 BrowserWindow。
      // attachView 内部受 browserVisible 保护，必须 show 才会 addChildView。
      // show 在有 web tab 时是幂等的，可安全重复调。
      await window.desktop.browser.show('ie')
      addressPushedUrlRef.current = address
      await window.desktop.browser.navigate('ie', target.toString())
    } catch (reason) {
      window.alert(`打开网页失败：${reason instanceof Error ? reason.message : String(reason)}`)
    }
  }

  const createTab = async () => {
    try {
      await window.desktop.browser.newTab('ie')
      // 强制触发 attachView，让新 tab 的 view 实际可见
      await window.desktop.browser.show('ie')
    } catch (reason) {
      window.alert(`新建标签失败：${reason instanceof Error ? reason.message : String(reason)}`)
    }
  }

  const activateTab = async (tab: BrowserTab) => {
    try {
      // 强制触发 attachView，确保切换标签后 view 可见
      await window.desktop.browser.show('ie')
      await window.desktop.browser.switchTab(tab.id)
      const next = await window.desktop.browser.getState('ie')
      setBrowserState(next)
      if (next) { setAddress(next.url); addressPushedUrlRef.current = next.url }
    } catch (reason) {
      window.alert(`切换标签失败：${reason instanceof Error ? reason.message : String(reason)}`)
    }
  }

  const closeTab = async (tabId: string) => {
    try {
      await window.desktop.browser.closeTab(tabId)
    } catch (reason) {
      window.alert(`关闭标签失败：${reason instanceof Error ? reason.message : String(reason)}`)
    }
  }

  const startPlugin = async () => {
    try {
      const state = await window.desktop.browser.startEbayPlugin()
      setPluginActive(state.active)
      setPluginRecognized(state.recognizedCount)
      setPluginSelected(state.selectedCount)
      setPluginProducts(state.products)
    } catch (reason) {
      window.alert(`采集插件启动失败：${reason instanceof Error ? reason.message : String(reason)}`)
    }
  }

  const translatePage = async (mode: BrowserTranslationMode, silent = false) => {
    if (translationRunningRef.current) return
    translationRunningRef.current = true
    if (!silent) setTranslating(true)
    try {
      const status = await window.desktop.browser.translate(mode)
      setTranslationCount((current) => current + status.translated)
      setTranslationActive(true)
      setTranslationMode(mode)
    } catch (reason) {
      if (!silent) window.alert(describeTranslateError(reason))
    } finally {
      translationRunningRef.current = false
      if (!silent) setTranslating(false)
    }
  }

  const restoreTranslation = async () => {
    try {
      await window.desktop.browser.restoreTranslation()
      setTranslationActive(false)
      setTranslationCount(0)
      setTranslationMenuOpen(false)
    } catch (reason) {
      window.alert(`恢复原网页失败：${reason instanceof Error ? reason.message : String(reason)}`)
    }
  }

  const onPluginConfirmHint = () => {
    window.alert('此功能需在「AI 跨境 → eBay 平台」工作台完成。')
  }

  // tabs 为空时（用户全部关闭了）自动重建一个 about:blank 占位标签。
  // 原因：IE 浏览页必须始终至少有 1 个 web tab，否则 slot 区域消失、面板高度异常。
  // 关键：通过 prevTabsLengthRef 区分两种「空」：
  //   - 用户主动关闭最后一个 tab（prev > 0 → 0）→ 需要兜底
  //   - remount 初始空（prev === 0 → 0）→ 不要兜底，避免切回 IE 浏览时多建一个 tab
  useEffect(() => {
    if (!active) return
    if (tabs.length !== 0) {
      prevTabsLengthRef.current = tabs.length
      return
    }
    if (prevTabsLengthRef.current === 0) return
    prevTabsLengthRef.current = 0
    let cancelled = false
    const spawn = async () => {
      try {
        await new Promise((resolve) => window.setTimeout(resolve, 80))
        if (cancelled) return
        await window.desktop.browser.newTab('ie')
        await new Promise((resolve) => window.setTimeout(resolve, 80))
        if (cancelled) return
        await window.desktop.browser.show('ie')
        await window.desktop.browser.navigate('ie', 'about:blank')
      } catch (reason) {
        if (!cancelled) console.warn('IE浏览空白占位标签创建失败：', reason)
      }
    }
    void spawn()
    return () => { cancelled = true }
  }, [active, tabs.length])

  // 组件卸载时关闭 BrowserView，避免退出登录后浏览器视图残留在 BrowserWindow。
  // 关键：必须用独立 useEffect（依赖 []），不能挂在已有 useEffect(..., [tabs.length]) 的 cleanup 上，
  // 否则关闭/新建 tab 时会触发 hide() 导致视图闪烁。
  // 参考：EbayPlatformWorkspace（App.tsx:2448-2449）的同款清理模式。
  useEffect(() => {
    return () => {
      void window.desktop.browser.hide()
    }
  }, [])

  return (
    <section className={`ie-browser-page${browserFullscreen?' app-browser-fullscreen':''}`}>
      <div className="ebay-browser-panel">
        <div className="tabs ebay-browser-tabs">
          <div className="tab-scroll">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={tab.active ? 'active' : ''}
                onClick={() => void activateTab(tab)}
                title={tab.title}
              >
                <span className={`ebay-tab-icon${tab.faviconUrl ? ' has-site-logo' : ''}`}>
                  {tab.faviconUrl ? (
                    <img
                      src={tab.faviconUrl}
                      alt=""
                      onError={(event) => {
                        event.currentTarget.hidden = true
                      }}
                    />
                  ) : (
                    'e'
                  )}
                </span>
                <b>{tab.title}</b>
                {tab.closable && (
                  <i
                    onClick={(event) => {
                      event.stopPropagation()
                      void closeTab(tab.id)
                    }}
                  >
                    ×
                  </i>
                )}
              </button>
            ))}
          </div>
          <button
            className="new-browser-tab"
            type="button"
            title="新建浏览页"
            aria-label="新建浏览页"
            onClick={() => void createTab()}
          >
            ＋
          </button>
          {browserState?.loading && (
            <span className="run-state loading">
              <i />
              页面加载中
            </span>
          )}
        </div>

        <form className="address-bar ebay-address-bar" onSubmit={navigate}>
          <button
            type="button"
            title="后退"
            disabled={!browserState?.canGoBack}
            onClick={() => void window.desktop.browser.back('ie')}
          >
            ←
          </button>
          <button
            type="button"
            title="前进"
            disabled={!browserState?.canGoForward}
            onClick={() => void window.desktop.browser.forward('ie')}
          >
            →
          </button>
          <button type="button" title="刷新" onClick={() => void window.desktop.browser.reload('ie')}>
            ↻
          </button>
          <input aria-label="网页地址" placeholder="输入网址并访问（首次访问会自动新建标签）" value={address} onChange={(event) => setAddress(event.target.value)} />
          <button className="address-go" type="submit">
            打开 <span>↗</span>
          </button>
          <button
            type="button"
            title="eBay 页面商品识别插件（仅识别与选取，确认采集请到 eBay 平台工作台）"
            className={`built-in-collector-trigger address-extra-btn${pluginActive ? ' active' : ''}`}
            onClick={() => (pluginActive ? onPluginConfirmHint() : void startPlugin())}
          >
            {pluginActive
              ? `🤖 采集插件 · 已开启 · 已选 ${pluginSelected} / 当前页识别 ${pluginRecognized}`
              : '🤖 启用采集插件'}
          </button>
          <div className="browser-translation address-extra-btn">
            <button
              type="button"
              className={`translation-trigger ${translationActive ? 'active' : ''}`}
              disabled={translating}
              onClick={() => (translationActive ? setTranslationMenuOpen((open) => !open) : void translatePage('BILINGUAL'))}
            >
              <span>
                {translating
                  ? '翻译中…'
                  : translationActive
                    ? `中文 ✓${translationCount ? ` · ${translationCount}` : ''}`
                    : '译 · 中文'}
              </span>
              <i>{translationMenuOpen ? '⌃' : '⌄'}</i>
            </button>
            {translationMenuOpen && (
              <div className="translation-menu">
                <b>网页翻译</b>
                <small>Qwen-MT Flash · 自动识别语种</small>
                <button
                  type="button"
                  className={translationMode === 'BILINGUAL' ? 'active' : ''}
                  onClick={() => {
                    setTranslationMenuOpen(false)
                    void translatePage('BILINGUAL')
                  }}
                >
                  <span>原文 + 中文</span>
                  <em>推荐</em>
                </button>
                <button
                  type="button"
                  className={translationMode === 'CHINESE' ? 'active' : ''}
                  onClick={() => {
                    setTranslationMenuOpen(false)
                    void translatePage('CHINESE')
                  }}
                >
                  <span>仅显示中文</span>
                </button>
                <button type="button" onClick={() => void translatePage(translationMode)}>
                  <span>翻译新增内容</span>
                </button>
                <button type="button" className="restore" onClick={() => void restoreTranslation()}>
                  <span>恢复原网页</span>
                </button>
              </div>
            )}
          </div>
        </form>

        <div ref={slotRef} className="browser-slot ebay-browser-slot" />
      </div>
    </section>
  )
}
