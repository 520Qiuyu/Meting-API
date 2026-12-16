/**
 * Hono 的 Context 变量表：`c.get(key)` / `c.set(key, value)` 用到的键都在这里收口，
 * 后续 JS 文件迁到 TS 时直接引用这些类型，不要再散落字符串 key。
 */

/** service/api.js 在请求过程中写入的上下文，供请求日志使用 */
export interface ApiLogContext {
  /** 平台标识，如 netease / tencent / kugou / qishui */
  platform: string
  /** 本次请求使用的 Cookie 记录 id，没有则为空串 */
  cookieId?: string
}

/** store 里保存的 API Token 记录（只列了鉴权链路用到的字段） */
export interface ApiTokenData {
  id?: string
  token?: string
  /** 创建者用户名，鉴权后写入 Variables.username */
  createdBy?: string
  name?: string
  [key: string]: unknown
}

/**
 * 传给 Hono 的泛型环境：new Hono<AppEnv>()。
 * 注意：AppEnv 只约束 c.get/c.set 的 Variables，不会自动推导请求体；
 * JSON 请求体请使用 c.req.json<T>()，类型集中定义在 src/types/requests.ts。
 */
export type AppEnv = {
  Variables: {
    /** 管理员账号或 API Token 的创建者 */
    username?: string
    /** 当前请求是否走 Bearer API Token 鉴权 */
    isApiToken?: boolean
    /** 命中 API Token 时 store.validateApiToken 返回的记录 */
    tokenData?: ApiTokenData
    /** 请求日志中间件读取的上下文 */
    apiLogContext?: ApiLogContext
    /** onError 写入的内部错误信息，供请求日志落库 */
    httpError?: string
  }
}
