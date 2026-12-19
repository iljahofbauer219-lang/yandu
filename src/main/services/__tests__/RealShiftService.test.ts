import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RealShiftService } from '../RealShiftService.js'

const state = vi.hoisted(() => ({ appPath: '' }))
vi.mock('electron', () => ({
  app: {
    getPath: () => path.join(os.tmpdir(), 'realshift-test-user-data'),
    getAppPath: () => state.appPath
  }
}))

describe('RealShift 打包运行目录', () => {
  let root = ''
  let resourcesPath: PropertyDescriptor | undefined

  beforeEach(() => {
    root = mkdtempSync(path.join(os.tmpdir(), 'realshift-root-'))
    resourcesPath = Object.getOwnPropertyDescriptor(process, 'resourcesPath')
  })

  afterEach(() => {
    if (resourcesPath) Object.defineProperty(process, 'resourcesPath', resourcesPath)
    else Reflect.deleteProperty(process, 'resourcesPath')
    rmSync(root, { recursive: true, force: true })
  })

  it('优先使用 external Python 可读取的 resources，而非 app.asar 虚拟路径', () => {
    const resources = path.join(root, 'resources')
    state.appPath = path.join(root, 'app.asar')
    for (const toolRoot of [resources, state.appPath]) {
      const workerDir = path.join(toolRoot, 'tools/realshift')
      mkdirSync(workerDir, { recursive: true })
      writeFileSync(path.join(workerDir, 'worker.py'), '')
    }
    Object.defineProperty(process, 'resourcesPath', { value: resources, configurable: true })

    expect((new RealShiftService() as any).resolveToolRoot()).toBe(resources)
  })
})
