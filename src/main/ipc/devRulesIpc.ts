import {
  appendDevRuleFile,
  optimizeDevRuleDraft,
  readDevRuleFile,
  requireDevRuleOwner,
  writeDevRuleSection,
  type DeepSeekOptimizeConfig,
  type DevRuleFetch
} from '../services/DevRulesService'

export interface DevRulesIpcDeps {
  handle(channel: string, listener: (event: unknown, ...args: any[]) => unknown): void
  fetchImpl: DevRuleFetch
  modelFetchImpl?: DevRuleFetch
  getServerUrl(): string
  getRootDir(): string | null
  deepseek?: DeepSeekOptimizeConfig
}

const NO_REPO_ROOT = '未找到仓库目录，开发规则仅在本机开发仓库环境可用'

export function registerDevRulesIpc(deps: DevRulesIpcDeps): void {
  const requireRoot = (): string => {
    const root = deps.getRootDir()
    if (!root) throw new Error(NO_REPO_ROOT)
    return root
  }
  const verifyOwner = (accessToken: unknown) => requireDevRuleOwner(accessToken, deps.fetchImpl, deps.getServerUrl())
  const modelFetch: DevRuleFetch = deps.modelFetchImpl ?? ((url, init) => globalThis.fetch(url, init))

  deps.handle('dev-rules:read', async (_event: unknown, pageKey: unknown, accessToken: unknown) => {
    await verifyOwner(accessToken)
    return readDevRuleFile(requireRoot(), pageKey)
  })

  deps.handle('dev-rules:save-section', async (_event: unknown, pageKey: unknown, sectionIndex: unknown, heading: unknown, body: unknown, accessToken: unknown) => {
    await verifyOwner(accessToken)
    return writeDevRuleSection(requireRoot(), pageKey, sectionIndex, heading, body)
  })

  deps.handle('dev-rules:append', async (_event: unknown, pageKey: unknown, title: unknown, body: unknown, accessToken: unknown) => {
    await verifyOwner(accessToken)
    return appendDevRuleFile(requireRoot(), pageKey, title, body)
  })

  deps.handle('dev-rules:optimize', async (_event: unknown, draft: unknown, accessToken: unknown) => {
    await verifyOwner(accessToken)
    return optimizeDevRuleDraft(draft, modelFetch, deps.deepseek)
  })
}
