import type { MiddlewareHandler } from 'hono'
import { getConnInfo } from '@hono/node-server/conninfo'
import store from '../store/index.ts'
import type { ApiLogContext, AppEnv } from '../types/hono.ts'

/** 请求体/查询串最多记录多少字符，避免大包把日志撑爆 */
const MAX_PARAM_CHARS = 2048
/** 响应体最多记录多少字符 */
const MAX_RESPONSE_CHARS = 2000
/** 控制台单行里 URL（path+query）最多打印多少字符 */
const MAX_CONSOLE_URL_CHARS = 300

/** 键名命中即打码：密码、token、Cookie、签名类字段不落库 */
const SENSITIVE_KEY = /pass(word|wd)?|token|secret|cookie|authorization|assertion|signature/i

/** 响应体里能解析出 code/error 时优先用它们，否则退回原始文本 */
const parseErrorPayload = (text: string): { code: string; error?: string } => {
  try {
    const payload = JSON.parse(text)
    return {
      code: typeof payload?.code === 'string' ? payload.code : '',
      error: typeof payload?.error === 'string' ? payload.error : undefined,
    }
  } catch {
    return { code: '', error: undefined }
  }
}

/** 递归给敏感字段打码；层数限制防止深结构拖慢日志 */
const maskSensitive = (value: unknown, depth = 0): unknown => {
  if (depth > 4) return '[deep]'
  if (Array.isArray(value)) return value.map((item) => maskSensitive(item, depth + 1))
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) =>
        SENSITIVE_KEY.test(key) ? [key, '***'] : [key, maskSensitive(item, depth + 1)],
      ),
    )
  }
  return value
}

/** 请求时间格式化为本地时间 YYYY-MM-DD HH:mm:ss（时间戳仍是请求开始那一刻，store 默认写的是落库时刻） */
const pad = (value: number, width = 2): string => String(value).padStart(width, '0')

const formatTime = (timestamp: number): string => {
  const date = new Date(timestamp)
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  )
}

/** 从流里最多读 limit 个字符，读完立刻 cancel，避免为日志把大响应/大请求读完 */
const readCapped = async (stream: ReadableStream<Uint8Array> | null, limit: number): Promise<string> => {
  if (!stream) return ''
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let text = ''
  try {
    while (text.length < limit) {
      const { done, value } = await reader.read()
      if (done) break
      text += decoder.decode(value, { stream: true })
    }
  } finally {
    try {
      await reader.cancel()
    } catch {
      // 流已关闭或已取消，忽略
    }
  }
  return text.slice(0, limit)
}

/** 查询串转对象，同名参数合并成数组；敏感键打码 */
const parseQuery = (url: string): Record<string, unknown> => {
  const result: Record<string, unknown> = {}
  for (const [key, value] of new URL(url).searchParams) {
    if (SENSITIVE_KEY.test(key)) {
      result[key] = '***'
      continue
    }
    const existing = result[key]
    if (existing === undefined) result[key] = value
    else if (Array.isArray(existing)) existing.push(value)
    else result[key] = [existing, value]
  }
  return result
}

/** 控制台里打印的查询串：打码后重新编码，保证单行且不含换行符 */
const formatQuery = (url: string): string => {
  const pairs: string[] = []
  for (const [key, value] of Object.entries(parseQuery(url))) {
    const values = Array.isArray(value) ? value : [value]
    for (const item of values) pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`)
  }
  return pairs.length ? `?${pairs.join('&')}` : ''
}

/** 超长 URL 截断，避免一行日志被超长查询串撑爆 */
const truncate = (text: string, limit: number): string =>
  text.length > limit ? `${text.slice(0, limit)}…` : text

/** 请求体转成可入库的形态：JSON 解析后递归打码，否则保留截断后的原文 */
const parseBody = (text: string): unknown => {
  try {
    return maskSensitive(JSON.parse(text))
  } catch {
    return text
  }
}

const readRequestBody = async (request: Request): Promise<unknown> => {
  if (!request.body) return undefined
  const text = await readCapped(request.clone().body, MAX_PARAM_CHARS)
  return text ? parseBody(text) : undefined
}

/**
 * 客户端 IP：优先反代头（X-Forwarded-For 取第一个、X-Real-IP 等），
 * 都没有才用 TCP 连接的对端地址。
 */
const getClientIp = (c: Parameters<MiddlewareHandler<AppEnv>>[0]): { ip: string; ipSource: string } => {
  const forwarded = c.req.header('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0].trim()
    if (first) return { ip: first, ipSource: 'x-forwarded-for' }
  }
  for (const header of ['x-real-ip', 'cf-connecting-ip', 'true-client-ip']) {
    const value = c.req.header(header)
    if (value?.trim()) return { ip: value.trim(), ipSource: header }
  }
  try {
    const address = getConnInfo(c as never).remote.address
    return { ip: address || '', ipSource: address ? 'socket' : '' }
  } catch {
    return { ip: '', ipSource: '' }
  }
}

/**
 * 访问日志 + 接口错误日志：
 * - 每个请求都打一行控制台访问日志（时间、方法、路径+参数、状态、耗时、IP）；
 * - 只有 status >= 400 的请求才写入 data/api_logs.json（含请求体、响应片段等明细）。
 *
 * 必须在响应生成之后才读得到状态码和响应体，所以先 await next()；
 * 但请求体要在 next() 之前克隆，否则路由消费后就拿不到了。
 */
export const requestLogMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const startedAt = Date.now()
  const startedMark = performance.now()

  // 只有出错时要落库明细，但请求体此时不读、next() 之后就没了，所以先克隆出来
  let requestBody: unknown
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    try {
      requestBody = await readRequestBody(c.req.raw)
    } catch {
      // 请求体读取失败（如流式上传）不影响正常处理
    }
  }

  await next()

  const path = c.req.path
  const status = c.res.status
  const durationMs = Math.round((performance.now() - startedMark) * 10) / 10
  const { ip, ipSource } = getClientIp(c)

  // 每个请求一行访问日志；URL 里的查询串打码后打印
  const target = truncate(`${path}${formatQuery(c.req.url)}`, MAX_CONSOLE_URL_CHARS)
  const line = ['[HTTP]', formatTime(startedAt), c.req.method, target, String(status), `${durationMs}ms`, ip || '-']
  if (status >= 400) {
    // 只有错误请求才需要往下解析响应体
    let response = ''
    try {
      response = await readCapped(c.res.clone().body, MAX_RESPONSE_CHARS)
    } catch {
      // 响应体已被消费或流式输出，忽略，后面用空串兜底
    }

    const { code, error: payloadError } = parseErrorPayload(response)
    const logContext: ApiLogContext = c.get('apiLogContext') ?? { platform: '', cookieId: '' }
    const internalError = c.get('httpError') ?? ''
    // 账号不可用属于业务预期，降为 warning；其余 >=500 记 error
    const accountUnavailable = code === 'MUSIC_ACCOUNT_UNAVAILABLE'
    const level = status >= 500 && !accountUnavailable ? 'error' : 'warning'

    if (code) line.push(`code=${code}`)

    try {
      await store.addApiLog({
        // 请求时间：本次请求开始的时刻，而不是响应写日志的时刻
        timestamp: startedAt,
        time: formatTime(startedAt),
        method: c.req.method,
        path,
        query: parseQuery(c.req.url),
        body: requestBody,
        status,
        durationMs,
        ip,
        ipSource,
        userAgent: c.req.header('user-agent') || '',
        referer: c.req.header('referer') || '',
        contentType: c.res.headers.get('content-type') || '',
        level,
        code,
        platform: logContext.platform || '',
        cookieId: logContext.cookieId || '',
        // onError 写入的内部错误优先，其次响应里的 error 字段，最后退回响应原文
        error: internalError || payloadError || response,
        // 响应结果片段（截断，最多 MAX_RESPONSE_CHARS 字符）
        response,
      })
    } catch (error) {
      console.error('[HTTP] 接口日志写入失败', error?.message || error)
    }
  }

  console.info(line.join(' '))
}
