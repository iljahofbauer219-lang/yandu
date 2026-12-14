/**
 * 标题审计口径守卫：
 * 数据优化（有已确认市场词）仍要求命中市场词；原标优化（无市场词）不得因「零命中」恒不通过，
 * 但字符上限、重复实义词、悬空连接词、未核实词四项照旧拦截。
 */
import { describe, expect, it } from 'vitest'
import { auditEbayTitle } from '../ebayTitleAudit'

const facts = ['Running Boards', 'Jeep Wrangler JL', 'Aluminum', '4 Doors']

describe('标题审计 · 市场词与无市场词双口径', () => {
  it('有已确认市场词时仍要求命中', () => {
    const terms = [{ term: 'running boards', count: 50, coverage: 100, factStatus: 'CONFIRMED' as const, factSource: '检索' }]
    const hit = auditEbayTitle('Running Boards for Jeep Wrangler JL 4 Doors', 'Running Boards for Jeep Wrangler', terms as never, facts)
    expect(hit.confirmedTermHits).toContain('running boards')
    expect(hit.passed).toBe(true)
    const miss = auditEbayTitle('Aluminum Side Steps for Jeep Wrangler JL', 'Running Boards for Jeep Wrangler', terms as never, facts)
    expect(miss.confirmedTermHits).toHaveLength(0)
    expect(miss.passed).toBe(false)
  })

  it('无市场词时干净的事实标题可通过', () => {
    const audit = auditEbayTitle('Running Boards for Jeep Wrangler JL 4 Doors Aluminum', 'Running Boards for Jeep Wrangler', [], facts)
    expect(audit.unverifiedTerms).toHaveLength(0)
    expect(audit.confirmedTermHits).toHaveLength(0)
    expect(audit.passed).toBe(true)
  })

  it('无市场词时未核实词、重复词、悬空连接词、超長照旧拦截', () => {
    expect(auditEbayTitle('Running Boards Titanium Alloy for Jeep Wrangler', 'Running Boards for Jeep', [], facts).passed).toBe(false)
    expect(auditEbayTitle('Running Boards Running Boards for Jeep Wrangler', 'Running Boards for Jeep', [], facts).passed).toBe(false)
    expect(auditEbayTitle('Running Boards for Jeep Wrangler with', 'Running Boards for Jeep', [], facts).passed).toBe(false)
    expect(auditEbayTitle(`${'Running Boards for Jeep Wrangler JL '.repeat(4)}Aluminum`, 'Running Boards', [], facts).passed).toBe(false)
  })
})

/**
 * 未核实词人工核认：核认只放行「未核实词」这一项，审计仍如实列出未核实词；
 * 超长、重复实义词、悬空连接词等其余阻断不因核认放行。
 */
describe('标题审计 · 未核实词人工核认', () => {
  const original = 'Universal steel over-cab truck bed rack for kayak'
  const truckFacts = ['steel', 'truck bed rack', 'kayak']

  it('未核实词全部人工核认后可通过，且仍如实列出未核实词', () => {
    const audit = auditEbayTitle('Steel Over-Cab Truck Bed Rack 800lb for Kayak', original, [], truckFacts, ['800lb'])
    expect(audit.unverifiedTerms).toEqual(['800lb'])
    expect(audit.manuallyVerifiedTerms).toEqual(['800lb'])
    expect(audit.pendingUnverifiedTerms).toHaveLength(0)
    expect(audit.passed).toBe(true)
  })

  it('未核认或撤销核认即恢复阻断', () => {
    const audit = auditEbayTitle('Steel Over-Cab Truck Bed Rack 800lb for Kayak', original, [], truckFacts)
    expect(audit.pendingUnverifiedTerms).toEqual(['800lb'])
    expect(audit.manuallyVerifiedTerms).toHaveLength(0)
    expect(audit.passed).toBe(false)
  })

  it('只核认一部分仍拦截，剩下的词继续算未核实', () => {
    const audit = auditEbayTitle('Steel Over-Cab Truck Bed Rack 800lb for Kayak Ladder', original, [], truckFacts, ['800lb'])
    expect(audit.unverifiedTerms).toEqual(['800lb', 'ladder'])
    expect(audit.manuallyVerifiedTerms).toEqual(['800lb'])
    expect(audit.pendingUnverifiedTerms).toEqual(['ladder'])
    expect(audit.passed).toBe(false)
  })

  it('核认不放行其余阻断：超长、重复实义词、悬空连接词照旧拦截', () => {
    const tooLong = auditEbayTitle('Steel Over-Cab Truck Bed Rack 800lb for Kayak Universal Adjustable Heavy Duty Contractor Pickup Lumber Surfboard Ladder', original, [], truckFacts, ['800lb', 'adjustable', 'heavy', 'duty', 'contractor', 'pickup', 'lumber', 'surfboard', 'ladder'])
    expect(tooLong.pendingUnverifiedTerms).toHaveLength(0)
    expect(tooLong.withinLimit).toBe(false)
    expect(tooLong.passed).toBe(false)

    const duplicated = auditEbayTitle('Steel Over-Cab Truck Bed Rack Rack 800lb for Kayak', original, [], truckFacts, ['800lb'])
    expect(duplicated.pendingUnverifiedTerms).toHaveLength(0)
    expect(duplicated.duplicateTerms).toContain('rack')
    expect(duplicated.passed).toBe(false)

    const dangling = auditEbayTitle('Steel Over-Cab Truck Bed Rack 800lb for Kayak with', original, [], truckFacts, ['800lb'])
    expect(dangling.pendingUnverifiedTerms).toHaveLength(0)
    expect(dangling.danglingConnector).toBe(true)
    expect(dangling.passed).toBe(false)
  })

  it('核认词按标题词同样的归一匹配，不吃未出现在未核实词表里的词', () => {
    const audit = auditEbayTitle('Steel Over-Cab Truck Bed Rack 800lb for Kayak', original, [], truckFacts, ['800LB', 'steel'])
    expect(audit.manuallyVerifiedTerms).toEqual(['800lb'])
    expect(audit.passed).toBe(true)
  })
})
