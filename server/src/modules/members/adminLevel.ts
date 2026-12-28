import { httpError } from '../../lib/errors.js'
import { OPERATION_PERMISSIONS, PERMISSIONS } from '../rbac/permissions.js'

export type AdminLevel = 'SUPER_ADMIN' | 'NORMAL_ADMIN'

export interface AdminLevelCaller {
  id: string
  isOwner: boolean
  adminLevel?: string | null
  permissions: Set<string>
}

export interface AdminLevelTarget {
  isOwner: boolean
  adminLevel?: string | null
}

export function normalizeAdminLevel(value: string | null | undefined): AdminLevel | null {
  return value === 'SUPER_ADMIN' || value === 'NORMAL_ADMIN' ? value : null
}

/** 普通管理员默认业务操作码：含 member.manage，排除 store.manage / role.manage 高危项 */
export const NORMAL_ADMIN_DEFAULT_OPERATION_CODES: readonly string[] = OPERATION_PERMISSIONS.filter(
  code => code !== 'store.manage' && code !== 'role.manage'
)

export function buildAdminLevelInitialPermissions(level: AdminLevel, requestedValidPerms: readonly string[]): string[] {
  if (level === 'SUPER_ADMIN') return [...PERMISSIONS]
  const requestedMenuCodes = requestedValidPerms.filter(code => code.startsWith('menu.'))
  const menuCodes = requestedMenuCodes.length > 0 ? requestedMenuCodes : PERMISSIONS.filter(code => code.startsWith('menu.'))
  return [...new Set([...menuCodes, ...NORMAL_ADMIN_DEFAULT_OPERATION_CODES])]
}

/** 非主帐号调用者授予的权限码必须全部在自身权限集内，防止建号/改权限/审核时提权 */
export function assertPermissionsWithinCaller(caller: AdminLevelCaller, codes: readonly string[]): void {
  if (caller.isOwner) return
  const above = codes.filter(code => !caller.permissions.has(code))
  if (above.length > 0) {
    throw httpError(403, 'PERMISSION_ABOVE_CALLER', `不能授予超出自身权限范围的权限：${above.slice(0, 5).join('、')}`)
  }
}

/**
 * 目标成员等级门禁（主帐号拦截 400 CANNOT_MODIFY_OWNER 由 findOrgMember 统一保留）：
 * - 目标超管：仅主帐号可管理（超管之间也不可互改，防自提权）
 * - 目标普通管理员：主帐号或超管可管理；普通管理员不可改同级（含自己）
 * - 目标普通成员（adminLevel=null）：原有 member.manage 持有者可管理，授予权限仍受 assertPermissionsWithinCaller 约束
 */
export function assertCanManageAdminTarget(caller: AdminLevelCaller, target: AdminLevelTarget): void {
  if (target.isOwner) throw httpError(400, 'CANNOT_MODIFY_OWNER', '不能对主帐号执行该操作')
  const targetLevel = normalizeAdminLevel(target.adminLevel)
  if (targetLevel === 'SUPER_ADMIN' && !caller.isOwner) {
    throw httpError(403, 'ADMIN_LEVEL_FORBIDDEN', '只有主帐号可以管理超级管理员')
  }
  if (targetLevel === 'NORMAL_ADMIN') {
    const callerLevel = normalizeAdminLevel(caller.adminLevel)
    if (!caller.isOwner && callerLevel !== 'SUPER_ADMIN') {
      throw httpError(403, 'ADMIN_LEVEL_FORBIDDEN', '只有主帐号或超级管理员可以管理普通管理员')
    }
  }
}
