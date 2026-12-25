export const PHONE_REGEX = /^1\d{10}$/

export const PERMISSIONS = [
  { code: 'user:manage', name: '用户管理', groupName: '系统管理' },
  { code: 'role:manage', name: '权限与角色管理', groupName: '系统管理' },
  { code: 'audit:view', name: '操作审计日志查看', groupName: '系统管理' },
  { code: 'category:manage', name: '分栏管理', groupName: '网址管理' },
  { code: 'site:manage', name: '网址内容管理', groupName: '网址管理' },
  { code: 'submission:review', name: '用户投稿审核', groupName: '网址管理' },
  { code: 'content:manage', name: '学习/资讯/视频发布', groupName: '内容运营' },
  { code: 'plan:manage', name: '套餐管理', groupName: '收费运营' },
  { code: 'order:manage', name: '订单与权益管理', groupName: '收费运营' },
] as const

export type PermissionCode = (typeof PERMISSIONS)[number]['code']

export const SYSTEM_ROLES: { code: string; name: string; description: string; permissions: PermissionCode[] }[] = [
  {
    code: 'SUPER_ADMIN',
    name: '超级管理员',
    description: '拥有全部后台权限',
    permissions: PERMISSIONS.map((p) => p.code),
  },
  {
    code: 'ADMIN',
    name: '运营管理员',
    description: '管理网址、分栏、审核与学习内容',
    permissions: ['category:manage', 'site:manage', 'submission:review', 'content:manage'],
  },
  {
    code: 'USER',
    name: '注册用户',
    description: '默认注册角色，可投稿网址',
    permissions: [],
  },
]
