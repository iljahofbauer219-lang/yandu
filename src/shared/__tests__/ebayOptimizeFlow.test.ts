import { describe, expect, it } from 'vitest'
import * as flow from '../ebayOptimizeFlow'

type Inspection = { blocked?: number; review?: number } | null | undefined
type Mode = 'ORIGINAL' | 'GENERATE' | 'SKIP'
type NoticeInput = {
  imagesReady: boolean
  connected: boolean
  originalVideoCount: number
  canBackfillVideos: boolean
}
type FlowApi = {
  resolveFinalImageInspectionIssues: (adopted: boolean, inspection: Inspection) => { blocked: number; review: number }
  ebayVideoNoticeVisibility: (mode: Mode, input: NoticeInput) => {
    showBackfill: boolean
    showImagesWarning: boolean
    showConfigurationWarning: boolean
  }
}
const api = flow as unknown as Partial<FlowApi>

describe('最终图集人工确认豁免', () => {
  it('人工确认后不再把自动检查未通过和待复核列为入仓阻断', () => {
    expect(api.resolveFinalImageInspectionIssues?.(true, { blocked: 8, review: 2 })).toEqual({ blocked: 0, review: 0 })
  })

  it('未人工确认时保留未通过和待复核阻断', () => {
    expect(api.resolveFinalImageInspectionIssues?.(false, { blocked: 8, review: 2 })).toEqual({ blocked: 8, review: 2 })
  })

  it('检查尚未返回时不伪造未通过数量', () => {
    expect(api.resolveFinalImageInspectionIssues?.(true, null)).toEqual({ blocked: 0, review: 0 })
    expect(api.resolveFinalImageInspectionIssues?.(false, undefined)).toEqual({ blocked: 0, review: 0 })
  })
})

describe('视频来源模式提示分流', () => {
  it('不制作视频时隐藏无视频、图片检查和方舟配置提示', () => {
    expect(api.ebayVideoNoticeVisibility?.('SKIP', {
      imagesReady: false, connected: false, originalVideoCount: 0, canBackfillVideos: true
    })).toEqual({ showBackfill: false, showImagesWarning: false, showConfigurationWarning: false })
  })

  it('使用原视频时保留图片检查和方舟配置提示', () => {
    expect(api.ebayVideoNoticeVisibility?.('ORIGINAL', {
      imagesReady: false, connected: false, originalVideoCount: 1, canBackfillVideos: false
    })).toEqual({ showBackfill: false, showImagesWarning: true, showConfigurationWarning: true })
  })

  it('生成新视频时保留三类既有提示', () => {
    expect(api.ebayVideoNoticeVisibility?.('GENERATE', {
      imagesReady: false, connected: false, originalVideoCount: 0, canBackfillVideos: true
    })).toEqual({ showBackfill: true, showImagesWarning: true, showConfigurationWarning: true })
  })

  it('素材和服务就绪时不额外制造提示', () => {
    expect(api.ebayVideoNoticeVisibility?.('GENERATE', {
      imagesReady: true, connected: true, originalVideoCount: 1, canBackfillVideos: true
    })).toEqual({ showBackfill: false, showImagesWarning: false, showConfigurationWarning: false })
  })
})
