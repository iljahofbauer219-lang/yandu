import { readDevRuleFile, requireDevRuleOwner, writeDevRuleFile, type DevRuleFetch } from '../services/DevRulesService'

export interface DevRulesIpcDeps {
  handle(channel: string, listener: (event: unknown, ...args: any[]) => unknown): void
  fetchImpl: DevRuleFetch
  getServerUrl(): string
  getRootDir(): string | null
}

const NO_REPO_ROOT = '未找到仓库目录，开发规则仅在本机开发仓库环境可用'

export function registerDevRulesIpc(deps: DevRulesIpcDeps): void {
  const requireRoot = (): string => {
    const root = deps.getRootDir()
    if (!root) throw new Error(NO_REPO_ROOT)
    return root
  }
  const verifyOwner = (accessToken: unknown) => requireDevRuleOwner(accessToken, deps.fetchImpl, deps.getServerUrl())

  deps.handle('dev-rules:read', async (_event: unknown, pageKey: unknown, accessToken: unknown) => {
    await verifyOwner(accessToken)
    return readDevRuleFile(requireRoot(), pageKey)
  })

  deps.handle('dev-rules:write', async (_event: unknown, pageKey: unknown, content: unknown, accessToken: unknown) => {
    await verifyOwner(accessToken)
    return writeDevRuleFile(requireRoot(), pageKey, content)
  })
}
