import type { EbayImageInspection } from './contracts'

/** 只有上游明确答复「地址已失效」才允许剔除引用；超时/断网等瞬时失败一律拒绝，避免误删健康图。 */
export function isDefinitelyDeadImage(image: EbayImageInspection | undefined): boolean {
  if (!image || image.reachable) return false
  return image.findings.some(finding => /HTTP (403|404|410)\b/.test(finding))
}
