import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { EbayContentOptimizationRecord, EbayTitleAudit, EbayTitleDecision, EbayTitleDecisionInput } from '../../../shared/contracts'
import { EbayCloudClient } from '../EbayCloudClient'
import { EbayCloudSyncService } from '../EbayCloudSyncService'
import type { AppDatabase as AppDatabaseType } from '../../database/AppDatabase'

const ctx = vi.hoisted(() => ({ dir: '' }))
vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))

const audit: EbayTitleAudit = {
  characterCount: 20, withinLimit: true, duplicateTerms: [], danglingConnector: false,
  confirmedTermHits: [], unverifiedTerms: [], manuallyVerifiedTerms: [], pendingUnverifiedTerms: [],
  coverageScore: 90, passed: true
}

const titleInput = (storeId: string, listingId: string, snapshotId = 'snap-local'): EbayTitleDecisionInput => ({
  storeId, listingId, researchSnapshotId: snapshotId,
  originalTitle: 'Original Chrome Bumper', selectedTitle: 'Chrome Bumper for Ford',
  selectedVariantId: 'SEARCH', variants: [], source: 'ORIGINAL_FACTS', factsKey: 'fk-1'
})

const contentResult = {
  englishDescription: 'Fits Ford models.', sections: [], sourceFacts: []
} as unknown as EbayContentOptimizationRecord['result']

const rawResponse = (body: string, status = 200) =>
  new Response(body, { status, headers: { 'Content-Type': 'application/json' } })

describe('eBay 云端空记录读取与本地图片检查乐观锁', () => {
  let db: AppDatabaseType
  let storeId = ''
  const listingId = 'PALLET-null-1'

  beforeAll(async () => {
    ctx.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdb-cloud-null-read-'))
    const { AppDatabase } = await import('../../database/AppDatabase.js')
    db = new AppDatabase()
    storeId = db.createEbayStore('砚都汽车店', 'null-test@example.test', 'enc', 'EBAY_US').id
  })

  afterAll(() => {
    ;(db as unknown as { database: { close(): void } }).database.close()
    if (ctx.dir && ctx.dir.startsWith(path.join(os.tmpdir(), 'appdb-cloud-null-read-'))) fs.rmSync(ctx.dir, { recursive: true, force: true })
  })

  const makeCloudClient = () => {
    const fetchImpl = (async (input: string | URL | Request) => {
      const url = String(input)
      if (url.endsWith('/ebay/stores/cloud-resolve')) return rawResponse(JSON.stringify({ id: 'cloud-store-1' }))
      if (url.endsWith(`/listings/${listingId}/title-decision`) || url.endsWith(`/listings/${listingId}/content-optimization`)) {
        return rawResponse('null')
      }
      if (url.endsWith('/listings/L-CLOUD/title-decision')) {
        const decision = { ...titleInput('cloud-store-1', 'L-CLOUD', ''), id: 'cloud-d1', status: 'CONFIRMED', confirmedAt: '2026-12-31T00:00:00.000Z', audit }
        delete (decision as Partial<EbayTitleDecision>).researchSnapshotId
        return rawResponse(JSON.stringify(decision))
      }
      if (url.endsWith('/listings/L-CLOUD/content-optimization')) {
        return rawResponse(JSON.stringify({ id: 'cloud-c1', storeId: 'cloud-store-1', listingId: 'L-CLOUD', selectedTitle: 'Cloud Title', result: contentResult }))
      }
      throw new Error(`unexpected request: ${url}`)
    }) as typeof fetch
    return new EbayCloudClient({ baseUrl: 'http://server.local:47823', fetchImpl, getAccessToken: () => 'tok-1' })
  }

  const makeService = () => {
    const service = new EbayCloudSyncService({
      db, client: makeCloudClient(), mediaRootDir: ctx.dir, stateFilePath: path.join(ctx.dir, 'sync-state.json')
    })
    service.setSession({ accessToken: 'tok-1', orgId: 'org-1' })
    return service
  }

  it('EbayCloudClient 保留 HTTP 200 JSON null，不折叠成空对象 {}', async () => {
    const client = makeCloudClient()
    const out = await client.request<unknown>('GET', `/ebay/stores/cloud-store-1/listings/${listingId}/title-decision`)
    expect(out).toBeNull()
  })

  it('云端无标题审核记录时回退本地 SQLite 读取，绝不把 undefined listingId 绑进 SQLite 参数 3', async () => {
    const service = makeService()
    const local = db.saveEbayTitleDecision(titleInput(storeId, listingId), audit)
    const got = await service.getTitleDecision(storeId, listingId)
    expect(got?.id).toBe(local.id)
    expect(got?.selectedTitle).toBe('Chrome Bumper for Ford')
  })

  it('云端无描述优化记录时回退本地 SQLite 读取，绝不把 undefined listingId 绑进 SQLite 参数 2', async () => {
    const service = makeService()
    const saved = db.saveEbayContentOptimizationRecord({ storeId, listingId, selectedTitle: 'Local Title', result: contentResult })
    const got = await service.getContentOptimization(storeId, listingId)
    expect(got?.id).toBe(saved.id)
    expect(got?.selectedTitle).toBe('Local Title')
  })

  it('云端返回有效记录时仍落本机缓存，且缺失 researchSnapshotId 不触发 NOT NULL 绑定异常', async () => {
    const service = makeService()
    const decision = await service.getTitleDecision(storeId, 'L-CLOUD')
    expect(decision?.listingId).toBe('L-CLOUD')
    expect(db.getEbayTitleDecision(storeId, 'L-CLOUD')?.selectedTitle).toBe('Chrome Bumper for Ford')
    const content = await service.getContentOptimization(storeId, 'L-CLOUD')
    expect(content?.storeId).toBe(storeId)
    expect(db.getEbayContentOptimizationRecord(storeId, 'L-CLOUD')?.selectedTitle).toBe('Cloud Title')
  })

  it('saveEbayImageVisualInspection 乐观锁：旧快照报告被拒绝，最新快照报告正常落库', async () => {
    const product = db.saveEbayLocalProductSnapshot({
      listing: {
        id: `${storeId}:EBAY_US:IMG-L1`, storeId, marketplaceId: 'EBAY_US', listingId: 'IMG-L1',
        sku: '', title: 'Chrome Bumper', price: '99.00', currency: 'USD', quantity: 1, imageUrl: '',
        categoryId: 'C1', categoryName: 'Parts', status: 'ACTIVE', viewUrl: 'https://www.ebay.com/itm/IMG-L1',
        updatedAt: '2026-12-31T00:00:00.000Z'
      },
      details: { url: 'https://www.ebay.com/itm/IMG-L1', itemSpecifics: [], condition: 'New', imageUrls: [], descriptionText: 'bumper' } as never,
      media: [], completeness: 85, missingFields: [], contentHash: 'hash-v1', capturedAt: '2026-12-31T00:00:00.000Z'
    })
    const v2 = db.saveEbayLocalProductSnapshot({
      listing: { ...product.snapshot.sourceListing, title: 'Chrome Bumper Updated', updatedAt: '2026-12-31T01:00:00.000Z' },
      details: product.snapshot.details, media: product.snapshot.media, completeness: 90, missingFields: [],
      contentHash: 'hash-v2', capturedAt: '2026-12-31T01:00:00.000Z'
    })
    const report = {
      checkedAt: '2026-12-31T01:05:00.000Z', model: 'qwen-vl', ruleSetVersion: (await import('../../../shared/ebayComplianceKnowledge.js')).EBAY_COMPLIANCE_KNOWLEDGE_VERSION, status: 'PASSED',
      checkedImageCount: 0, passed: 0, failed: 0, review: 0, message: '通过', images: []
    } as unknown as Parameters<AppDatabaseType['saveEbayImageVisualInspection']>[2]

    expect(() => db.saveEbayImageVisualInspection(v2.id, product.snapshot, report)).toThrow('本地产品内容已变化，请按最新版本重新检查')
    expect(() => db.saveEbayImageVisualInspection(v2.id, v2.snapshot, report)).not.toThrow()
    expect(db.getEbayImageVisualInspection(v2.id)?.model).toBe('qwen-vl')
  })
})
