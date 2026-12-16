import type { MiddlewareHandler } from 'hono'
import { adminPageHandler } from '../admin/page.js'
import store from '../store/index.ts'
import config from '../config.ts'
import type { AppEnv } from '../types/hono.ts'

/** 后台路径以 store 里的配置为准，没有则回落到环境变量 ADMIN_PATH */
const getAdminPath = (): string => store.getAdminPath() || config.ADMIN_PATH

/** 命中后台路径时由后台页面处理器接管，否则继续走后续路由 */
export const adminPageMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const adminPath = getAdminPath()
  const path = c.req.path

  if (path === `/${adminPath}` || path.startsWith(`/${adminPath}/`)) {
    return adminPageHandler(c)
  }

  await next()
}
