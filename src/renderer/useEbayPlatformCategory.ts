import { useCallback, useEffect, useRef, useState } from 'react'
import type { EbayLocalProduct, EbayPlatformCategoryOption } from '../shared/contracts'

export interface PlatformCategoryController {
  options: EbayPlatformCategoryOption[]
  busy: boolean
  error: string
  pick: string
  savedId: string
  savedName: string
  setPick: (id: string) => void
  refresh: () => void
  confirm: () => void
}

interface Args {
  product: EbayLocalProduct | null
  onUpdated: (product: EbayLocalProduct) => void
  notify: (message: string) => void
  fail: (message: string) => void
  /** 本地行核心词为空时的同源回落（与 AI优化核心商品词输入同序：偏好‖标题建议），避免 seed 重建行误报缺核心词 */
  fallbackCoreTerm?: string
}

/**
 * 平台类目报错只留主进程给出的完整中文原因：Electron IPC 会把主进程错误包一层
 * 「Error invoking remote method '…': Error: 」英文技术串，直接显示会违反「错误必须是完整中文」。
 */
export const readablePlatformCategoryError = (reason: unknown): string => {
  const raw = reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : ''
  const cleaned = raw.replace(/^Error invoking remote method '[^']*':\s*/, '').replace(/^Error:\s*/, '').trim()
  return cleaned || '获取平台类目失败'
}

/** 平台类目选择：按核心商品词拉 eBay 已成交类目候选，默认销量最大者；确定后落库 */
export function useEbayPlatformCategory({ product, onUpdated, notify, fail, fallbackCoreTerm }: Args): PlatformCategoryController {
  const [options, setOptions] = useState<EbayPlatformCategoryOption[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pick, setPick] = useState('')
  const productId = product?.id || ''
  const storeId = product?.storeId || ''
  const coreTerm = product ? (product.coreTermEn || product.coreTermZh || fallbackCoreTerm || '').trim() : ''
  const savedId = product?.platformCategoryId || ''
  const savedName = product?.platformCategoryName || ''
  const attemptedFor = useRef('')
  const prevProductId = useRef('')

  useEffect(() => {
    // 换产品才清空候选；同产品保存后只回显，避免下拉被清空
    if (prevProductId.current !== productId) {
      prevProductId.current = productId
      setOptions([])
      attemptedFor.current = ''
    }
    setPick(savedId)
    setError('')
  }, [productId, savedId])

  // 选值即落库：默认值加载与手动改选都经既有 IPC 静默写库（不 notify 防刷屏），
  // 关编辑器后发布/读刊登规则门禁仍读得到 platformCategoryId（21:01 残留误报根因）；「确定」按钮保留为显式重存。
  useEffect(() => {
    if (!product || !pick || pick === savedId) return
    const chosen = options.find(option => option.categoryId === pick)
    if (!chosen) return
    let alive = true
    window.desktop.ebay.setLocalPlatformCategory(product.id, pick, chosen.name || pick).then(updated => {
      if (alive) onUpdated(updated)
    }).catch(() => undefined)
    return () => { alive = false }
  }, [productId, pick, savedId, options])

  const refresh = useCallback(() => {
    if (!product || busy) return
    if (!coreTerm) { setError('缺少核心商品词，无法获取平台类目'); return }
    attemptedFor.current = productId
    setBusy(true)
    setError('')
    window.desktop.ebay.platformCategories(storeId, coreTerm).then(list => {
      setOptions(list)
      setPick(current => {
        if (current && list.some(item => item.categoryId === current)) return current
        if (savedId && list.some(item => item.categoryId === savedId)) return savedId
        return list[0]?.categoryId || ''
      })
    }).catch(reason => {
      setError(readablePlatformCategoryError(reason))
    }).finally(() => setBusy(false))
  }, [product, busy, coreTerm, productId, storeId, savedId])

  useEffect(() => {
    if (product && coreTerm && !savedId && attemptedFor.current !== productId) refresh()
  }, [product, coreTerm, savedId, productId, refresh])

  const confirm = useCallback(() => {
    if (!product || busy) return
    if (!pick) { fail('请先选择一个平台类目'); return }
    const chosen = options.find(item => item.categoryId === pick)
    setBusy(true)
    window.desktop.ebay.setLocalPlatformCategory(product.id, pick, chosen?.name || pick).then(updated => {
      onUpdated(updated)
      notify(`平台类目已保存为『${chosen?.name || pick}』`)
    }).catch(reason => {
      fail(readablePlatformCategoryError(reason))
    }).finally(() => setBusy(false))
  }, [product, busy, pick, options, onUpdated, notify, fail])

  return { options, busy, error, pick, savedId, savedName, setPick, refresh, confirm }
}
