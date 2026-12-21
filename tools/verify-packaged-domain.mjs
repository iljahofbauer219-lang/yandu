/**
 * 打包核验：安装包 asar 必须含 @sourcing/candidate-domain 运行时（dist + package.json），
 * 否则主进程 require 该 workspace 包时启动崩溃（2026-12-21 Windows 1.0.28 事故根因）。
 * 用法：node tools/verify-packaged-domain.mjs <app.asar 路径>
 * 缺失即 exit 1。只读，不写包。
 */
import { createRequire } from 'node:module'
import path from 'node:path'
import fs from 'node:fs'

const require = createRequire(import.meta.url)
const asarPath = process.argv[2]
if (!asarPath || !fs.existsSync(asarPath)) {
  console.error('用法：node tools/verify-packaged-domain.mjs <app.asar 路径>（文件须存在）')
  process.exit(2)
}

let asar
try {
  asar = require('@electron/asar')
} catch {
  const fallback = '/Users/zyc/Desktop/砚都跨境/node_modules/.pnpm/@electron+asar@3.4.1/node_modules/@electron/asar'
  asar = require(fallback)
}

const files = asar.listPackage(asarPath).map(f => f.replace(/\\/g, '/'))
const required = [
  '/node_modules/@sourcing/candidate-domain/package.json',
  '/node_modules/@sourcing/candidate-domain/dist/index.js',
  '/node_modules/@sourcing/candidate-domain/dist/workspace.js',
  '/node_modules/@sourcing/candidate-domain/dist/candidateIdentity.js',
  '/node_modules/@sourcing/candidate-domain/dist/candidateFacts.js'
]
const missing = required.filter(f => !files.includes(f))
if (missing.length) {
  console.error('ABORT: 安装包缺少 @sourcing/candidate-domain 运行时，主进程将启动崩溃：')
  for (const f of missing) console.error('  缺 ' + f)
  process.exit(1)
}
console.log('✓ 安装包含 @sourcing/candidate-domain 运行时（' + required.length + ' 个关键文件齐全）')
