import { readEnv, readEnvBoolean, readEnvString } from './env.ts'
import type { AppConfig } from './types/config.ts'

/** 后台路径前缀去首尾斜杠："/admin/" -> "admin" */
const stripSlashes = (value: string): string => value.replace(/^\/+|\/+$/g, '')

/** 只认环境变量；部署在海外时通过 OVERSEAS=1 显式开启 */
const OVERSEAS = readEnvBoolean('OVERSEAS')

/** 未设置时为数字 5677；设置了就是环境变量里的字符串 */
const PORT = readEnv('PORT') ?? 5677

const config: AppConfig = {
  OVERSEAS,
  PORT,
  ADMIN_PATH: stripSlashes(readEnvString('ADMIN_PATH', 'admin')),
  ADMIN_USERNAME: readEnvString('ADMIN_USERNAME', 'admin').trim() || 'admin',
  ADMIN_PASSWORD: readEnvString('ADMIN_PASSWORD', 'admin123'),
}

export default config
