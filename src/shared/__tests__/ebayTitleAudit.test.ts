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
