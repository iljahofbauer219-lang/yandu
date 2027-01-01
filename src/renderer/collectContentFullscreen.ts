export const COLLECT_CONTENT_FULLSCREEN_PAGES = ['ozon', 'comparison', 'review'] as const

export function isCollectContentFullscreenPage(page: string): boolean {
  return (COLLECT_CONTENT_FULLSCREEN_PAGES as readonly string[]).includes(page)
}
