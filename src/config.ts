import { readEnv, readEnvBoolean, readEnvString } from './utils/env.ts'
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

// 打印加载到的环境变量
const ansi = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  magenta: '\x1b[35m',
  border: '\x1b[90m',
}
const stripAnsi = (value: string) => value.replace(/\x1b\[[0-9;]*m/g, '')
const visibleWidth = (value: string) => [...stripAnsi(value)].length
const colorize = (value: unknown) => {
  if (typeof value === 'boolean') return `${ansi.yellow}${value}${ansi.reset}`
  if (typeof value === 'number') return `${ansi.green}${value}${ansi.reset}`
  return `${ansi.cyan}${String(value)}${ansi.reset}`
}
const configPreview = {
  OVERSEAS: config.OVERSEAS,
  PORT: config.PORT,
  ADMIN_PATH: config.ADMIN_PATH,
  ADMIN_USERNAME: config.ADMIN_USERNAME,
  ADMIN_PASSWORD: config.ADMIN_PASSWORD,
}
const keyWidth = Math.max(...Object.keys(configPreview).map((key) => key.length))
const title = `${ansi.magenta}Config${ansi.reset} 已加载配置`
const rows = [
  title,
  '',
  ...Object.entries(configPreview).map(
    ([key, value]) => `${ansi.dim}${key.padEnd(keyWidth)}${ansi.reset}  ${colorize(value)}`,
  ),
]
const innerWidth = Math.max(...rows.map(visibleWidth), 28)
const padRow = (content: string) => {
  const padding = ' '.repeat(Math.max(0, innerWidth - visibleWidth(content)))
  return `${ansi.border}│${ansi.reset} ${content}${padding} ${ansi.border}│${ansi.reset}`
}
const top = `${ansi.border}┌${'─'.repeat(innerWidth + 2)}┐${ansi.reset}`
const bottom = `${ansi.border}└${'─'.repeat(innerWidth + 2)}┘${ansi.reset}`
console.info([top, ...rows.map(padRow), bottom].join('\n'))

export default config
