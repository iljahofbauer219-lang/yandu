import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 采集工作台左栏顶部只保留主标题「采集工作台」：
 * 英文小标 COLLECTION WORKBENCH 与副标题「配置采集平台、入口和任务参数」按设计删除，
 * 且不留空占位元素与失效样式。
 */
const read = (file: string) => readFileSync(path.resolve(process.cwd(), file), 'utf8')

describe('采集工作台标题区只保留主标题', () => {
  const heading = read('src/renderer/App.tsx').match(/<div className="task-workbench-heading">[\s\S]*?<\/div>/)?.[0] ?? ''

  it('删掉英文小标 COLLECTION WORKBENCH', () => {
    expect(heading, '标题区不再有英文小标').not.toContain('COLLECTION WORKBENCH')
  })

  it('删掉副标题「配置采集平台、入口和任务参数」', () => {
    expect(heading, '标题区不再有副标题').not.toContain('配置采集平台、入口和任务参数')
  })

  it('保留主标题「采集工作台」', () => {
    expect(heading, '主标题保留').toContain('采集工作台')
  })

  it('删除后不留空的 small/p 占位', () => {
    expect(heading, '不再有 small 元素').not.toMatch(/<small/)
    expect(heading, '不再有 p 元素').not.toMatch(/<p[\s>]/)
  })

  it('样式层不再保留已删副标题的专属规则', () => {
    expect(read('src/renderer/styles.css'), '专属 p 规则已清理').not.toContain('.task-workbench-heading p')
  })
})
