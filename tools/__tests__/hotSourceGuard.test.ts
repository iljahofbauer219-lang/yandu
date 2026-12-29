/**
 * 热更来源守卫（2026-12-25 并行 worktree 覆盖 ~/yandu-hot 致活体回退无修复包事故）：
 * sync-hot 写来源元数据；restart-app.sh 在杀实例之前拒绝「来源提交落后于当前 HEAD」的热更包。
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const sync = readFileSync(path.resolve(__dirname, '../sync-hot.mjs'), 'utf8')
const restart = readFileSync(path.resolve(__dirname, '../restart-app.sh'), 'utf8')

describe('热更来源元数据', () => {
  it('sync-hot 写 build-source.json（commit＋worktree＋builtAt）', () => {
    expect(sync).toContain("fs.writeFileSync(path.join(HOT, 'build-source.json'), JSON.stringify({ commit, worktree: root, builtAt }, null, 2))")
    expect(sync).toContain("spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' })")
  })
})

describe('重启来源守卫', () => {
  it('落后于 HEAD 的热更包拒绝重启，且守卫位于杀实例之前', () => {
    expect(restart).toContain('git merge-base --is-ancestor "$hot_commit" "$head_commit"')
    expect(restart).toContain('落后于当前 HEAD')
    expect(restart).toContain('请先在本仓跑 npm run hot:sync 再重启')
    expect(restart).toContain('hot_dir="${YANDU_HOT_DIR:-$HOME/yandu-hot}"')
    const guardAt = restart.indexOf('src_file="$hot_dir/build-source.json"')
    const killAt = restart.indexOf('杀旧实例')
    expect(guardAt).toBeGreaterThan(-1)
    expect(killAt).toBeGreaterThan(guardAt)
  })
  it('legacy 缺失/分叉/领先不拦（只在本仓落后时拒绝）', () => {
    expect(restart).toContain('if [ -f "$src_file" ]; then')
    expect(restart).toContain('[ "$hot_commit" != "$head_commit" ]')
  })
})