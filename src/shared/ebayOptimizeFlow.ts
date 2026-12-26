export interface EbayFinalImageInspectionIssues {
  blocked: number
  review: number
}

export function resolveFinalImageInspectionIssues(
  imageAdoptionComplete: boolean,
  inspection: { blocked?: number; review?: number } | null | undefined
): EbayFinalImageInspectionIssues {
  if (imageAdoptionComplete) return { blocked: 0, review: 0 }
  return { blocked: inspection?.blocked ?? 0, review: inspection?.review ?? 0 }
}

export type EbayVideoSourceMode = 'ORIGINAL' | 'GENERATE' | 'SKIP'

export function ebayVideoNoticeVisibility(
  mode: EbayVideoSourceMode,
  input: {
    imagesReady: boolean
    connected: boolean
    originalVideoCount: number
    canBackfillVideos: boolean
  }
) {
  const needsVideoNotices = mode !== 'SKIP'
  return {
    showBackfill: needsVideoNotices && input.originalVideoCount === 0 && input.canBackfillVideos,
    showImagesWarning: needsVideoNotices && !input.imagesReady,
    showConfigurationWarning: needsVideoNotices && !input.connected
  }
}
