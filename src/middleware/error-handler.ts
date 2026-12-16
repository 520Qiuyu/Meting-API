import type { ErrorHandler } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import type { AppEnv } from '../types/hono.ts'

/** 请求体不是合法 JSON（SyntaxError）或显式 400 的错误一律按请求格式无效处理 */
const isInvalidRequest = (error: Error): boolean =>
  error instanceof SyntaxError || (error as Error & { status?: number }).status === 400

/** onError 兜底：写回统一的 JSON 错误结构，并把原始信息留给请求日志 */
export const errorHandler: ErrorHandler<AppEnv> = (error, c) => {
  const invalid = isInvalidRequest(error)
  const status = (invalid ? 400 : 500) as ContentfulStatusCode

  c.set('httpError', error?.message || (invalid ? '请求格式无效' : '服务请求失败'))
  console.error('[HTTP]', c.req.method, invalid ? 'INVALID_REQUEST' : 'INTERNAL_ERROR')

  return c.json(
    {
      success: false,
      error: invalid ? '请求格式无效' : '服务请求失败',
      code: invalid ? 'INVALID_REQUEST' : 'INTERNAL_ERROR',
    },
    status,
  )
}
