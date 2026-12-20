import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = readFileSync('src/main/browser/BrowserWorkspace.ts', 'utf8')
const extract = source.slice(source.indexOf('private async extractGigaFacts'), source.indexOf('async rereadSupplyCandidate'))

describe('大健云仓重读主图接线', () => {
  it('像正式采集一样轮询画廊，并以严格画廊模式选图', () => {
    expect(extract).toContain('(async () => {')
    expect(extract).toContain('const choicesOf=()=>')
    expect(extract).toContain('for(let wait=0;wait<8;wait+=1)')
    expect(extract).toContain('pickMain(choices,true)')
  })
})
