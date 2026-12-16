import type { MiddlewareHandler } from "hono";
import { authMiddleware } from "./auth.ts";
import type { AppEnv } from "../types/hono.ts";
import type { QishuiSecondVerifySessionBody } from "../types/requests.ts";
import { hasQishuiQrSession } from "../providers/qishui/qr.js";

/**
 * 汽水二次验证 iframe 专用鉴权。
 *
 * `security_host.html` 以同源 iframe 内嵌（sandbox 必须带 `allow-same-origin`，否则官方
 * SDK 读写 Cookie 会抛 SecurityError），但子页面发起请求时无法携带 `X-Auth-Token` 等
 * 自定义请求头，因此这几条路由不能只依赖 authMiddleware。
 *
 * 这里采用能力凭证模型：二维码 token 由后台创建扫码会话时下发，仅在会话存活期间
 * 有效，且无法被外部猜测。已登录的管理员仍可通过常规请求头或 API Token 访问。
 */
export const qishuiVerifyAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (c.req.header("X-Auth-Token") || c.req.header("Authorization")) {
    return authMiddleware(c, next);
  }
  let body: QishuiSecondVerifySessionBody = {};
  try {
    body = (await c.req.raw.clone().json()) as QishuiSecondVerifySessionBody;
  } catch {
    body = {};
  }
  const key = body.key || body.token || c.req.query("key") || c.req.query("token");
  if (key && hasQishuiQrSession(key)) {
    c.set("username", "qishui-verify");
    return await next();
  }
  return authMiddleware(c, next);
};
