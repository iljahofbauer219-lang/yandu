import type { FastifyReply, FastifyRequest } from 'fastify'

export interface CurrentUser {
  id: string
  phone: string
  nickname: string | null
  status: 'ACTIVE' | 'DISABLED'
  roles: string[]
  permissions: string[]
}

export interface JwtPayload {
  sub: string
  phone: string
  tokenVersion: number
}

declare module 'fastify' {
  interface FastifyRequest {
    currentUser: CurrentUser | null
  }
}

export async function authenticate(req: FastifyRequest, reply: FastifyReply) {
  try {
    await req.jwtVerify<JwtPayload>()
  } catch {
    return reply.code(401).send({ message: '请先登录' })
  }
  const payload = req.user as unknown as JwtPayload
  const dbUser = await req.server.prisma.user.findUnique({
    where: { id: payload.sub },
    include: {
      roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
    },
  })
  if (!dbUser || dbUser.status !== 'ACTIVE') {
    return reply.code(401).send({ message: '账号不存在或已被停用' })
  }
  if (dbUser.tokenVersion !== payload.tokenVersion) {
    return reply.code(401).send({ message: '登录状态已失效，请重新登录' })
  }
  req.currentUser = {
    id: dbUser.id,
    phone: dbUser.phone,
    nickname: dbUser.nickname,
    status: dbUser.status,
    roles: dbUser.roles.map((r) => r.role.code),
    permissions: Array.from(new Set(dbUser.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.code)))),
  }
}

export function requirePermissions(...codes: string[]) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    await authenticate(req, reply)
    if (reply.sent || !req.currentUser) return
    if (req.currentUser.roles.includes('SUPER_ADMIN')) return
    const owned = new Set(req.currentUser.permissions)
    const missing = codes.filter((c) => !owned.has(c))
    if (missing.length > 0) {
      return reply.code(403).send({ message: '没有操作权限', missingPermissions: missing })
    }
  }
}

export function requireAnyPermission(...codes: string[]) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    await authenticate(req, reply)
    if (reply.sent || !req.currentUser) return
    if (req.currentUser.roles.includes('SUPER_ADMIN')) return
    if (!codes.some((c) => req.currentUser!.permissions.includes(c))) {
      return reply.code(403).send({ message: '没有操作权限' })
    }
  }
}
