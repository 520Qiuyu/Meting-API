/** 原始环境变量：来自 .env / 容器 env / 平台 env，一律是字符串，未设置即 undefined */
export interface ConfigEnv {
  /** 任意非空值开启海外模式 */
  OVERSEAS?: string
  /** 监听端口，缺省 5677。注意从 env 读到的是字符串 */
  PORT?: string
  /** 后台路径前缀，会剥掉首尾斜杠，缺省 "admin" */
  ADMIN_PATH?: string
  /** 后台用户名，trim 后为空则回落 "admin" */
  ADMIN_USERNAME?: string
  /** 后台密码，缺省 "admin123" */
  ADMIN_PASSWORD?: string
}

/** 其他模块直接读 process.env 的可选变量（config.ts 不管，但同属一个环境面） */
export interface OptionalEnv {
  /** 数据目录，缺省 ./data */
  DATA_DIR?: string
  /** 运行时标识，缺省自动探测 */
  RUNTIME?: string
  /** 网易电台分页间隔毫秒，缺省 400 */
  NETEASE_DJ_PAGE_DELAY_MS?: string
  /** 汽水远程签名服务地址 */
  QISHUI_SIGNER_URL?: string
  /** Chromium 路径 */
  QISHUI_CHROMIUM_PATH?: string
  /** Chromium 路径（优先级高于 QISHUI_CHROMIUM_PATH） */
  PUPPETEER_EXECUTABLE_PATH?: string
  /** Cookie 加密密钥：32 字节 base64 或 64 位 hex */
  METING_COOKIE_ENCRYPTION_KEY?: string
  /** Cookie 密钥文件路径，缺省 data/cookie-encryption.key */
  METING_COOKIE_KEY_FILE?: string
}

/** 归一化后的配置，即 `src/config.ts` 默认导出的形态 */
export interface AppConfig {
  /** 是否海外模式 */
  readonly OVERSEAS: boolean
  /** 运行端口；未设置时为数字 5677，设置了就是字符串 */
  readonly PORT: string | number
  /** 后台管理路径，例如 "admin" */
  readonly ADMIN_PATH: string
  /** 后台管理默认用户名 */
  readonly ADMIN_USERNAME: string
  /** 后台管理默认密码 */
  readonly ADMIN_PASSWORD: string
}

/** AppConfig 的键 */
export type ConfigKey = keyof AppConfig

/** 读取单个环境变量的函数签名 */
export type EnvReader = (key: keyof ConfigEnv) => string | undefined

/** Node 环境下 `globalThis.process` 的最小可用面 */
export interface NodeProcessLike {
  env?: Record<string, string | undefined>
}
