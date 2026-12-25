import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8790),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET 至少 16 位'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  NODE_ENV: z.string().default('development'),
  ALIYUN_SMS_ACCESS_KEY_ID: z.string().optional().default(''),
  ALIYUN_SMS_ACCESS_KEY_SECRET: z.string().optional().default(''),
  ALIYUN_SMS_SIGN_NAME: z.string().optional().default(''),
  ALIYUN_SMS_TEMPLATE_CODE: z.string().optional().default(''),
})

export type AppConfig = z.infer<typeof envSchema>

export function loadConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  return envSchema.parse(env)
}
