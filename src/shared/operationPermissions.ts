/**
 * ERP/操作类权限码清单（客户端侧真值，供成员权限面板显示与提交）。
 * 与服务端 server/src/modules/rbac/permissions.ts 的 OPERATION_PERMISSIONS 对账，
 * 漂移由 src/shared/__tests__/operationPermissions.test.ts 守卫。
 * 背景：成员面板 historically 仅展示 menu.*，erp.* 等操作码不显示不提交，
 * 导致「UI 看起来同权 ≠ 有效同权」的成员间漂移（2026-12-24 根治）。
 */
export const OPERATION_CODES = [
  'store.manage',
  'member.manage',
  'role.manage',
  'collection.run',
  'product.edit',
  'ai.use',
  'publish.run',
  'compliance.manage',
  'report.view:all',
  'report.view:self',
  'erp.collect',
  'erp.source.view',
  'erp.source.manage',
  'erp.warehouse.view',
  'erp.warehouse.edit',
  'erp.pricing.manage',
  'erp.changes.resolve',
  'dashboard.view'
] as const

export type OperationCode = (typeof OPERATION_CODES)[number]

export const OPERATION_LABELS: Record<OperationCode, string> = {
  'store.manage': '店铺管理',
  'member.manage': '成员管理',
  'role.manage': '角色管理',
  'collection.run': '店铺采集',
  'product.edit': '本地产品编辑',
  'ai.use': 'AI 优化',
  'publish.run': '线上发布',
  'compliance.manage': '合规知识库管理',
  'report.view:all': '全员用量报表',
  'report.view:self': '本人用量报表',
  'erp.collect': 'ERP 采集入库',
  'erp.source.view': '货盘来源敏感字段可见',
  'erp.source.manage': '货盘与抓取规则管理',
  'erp.warehouse.view': 'ERP 产品库查看',
  'erp.warehouse.edit': 'ERP 产品加工操作',
  'erp.pricing.manage': 'ERP 定价规则配置',
  'erp.changes.resolve': 'ERP 巡盘变更确认',
  'dashboard.view': '团队工作台首页'
}

export function isOperationCode(code: string): code is OperationCode {
  return (OPERATION_CODES as readonly string[]).includes(code)
}