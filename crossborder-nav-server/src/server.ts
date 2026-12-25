import { loadConfig } from './config.js'
import { createPrisma } from './prisma.js'
import { buildApp } from './app.js'

const config = loadConfig()
const prisma = createPrisma()
const app = await buildApp({ config, prisma })

await app.listen({ host: config.HOST, port: config.PORT })
console.log(`[crossborder-nav-server] listening on http://${config.HOST}:${config.PORT}`)
