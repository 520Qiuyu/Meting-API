import type { NodeProcessLike } from '../types/config.ts'

/** process 挂在 globalThis 上的最小可用面 */
const globalScope = globalThis as typeof globalThis & {
  process?: NodeProcessLike
}

/**
 * 读取单个环境变量（仅 Node / Bun 的 process.env）。
 * 空字符串按「未设置」处理，与原 `env.X || undefined` 的语义一致。
 */
export const readEnv = (key: string): string | undefined => {
  const value = globalScope.process?.env?.[key]
  return value || undefined
}

/** 读字符串，未设置或为空时回落到 fallback */
export const readEnvString = (key: string, fallback = ''): string => readEnv(key) ?? fallback

/** 读开关：任意非空值即为 true（"0"、"false" 也算 true，与 Boolean() 一致） */
export const readEnvBoolean = (key: string): boolean => Boolean(readEnv(key))

/** 读整数，非法值或负数回落到 fallback */
export const readEnvInt = (key: string, fallback: number): number => {
  const parsed = Number(readEnv(key))
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}
