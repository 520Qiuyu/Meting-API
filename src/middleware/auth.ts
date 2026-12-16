import type { Context, MiddlewareHandler } from "hono";
import store from "../store/index.ts";
import type { ApiTokenData, AppEnv } from "../types/hono.ts";

const extractBearerToken = (authHeader: string | undefined): string => {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return "";
  return authHeader.substring(7).trim();
};

const applyApiTokenContext = (c: Context<AppEnv>, tokenData: ApiTokenData): void => {
  c.set("username", tokenData.createdBy || "api");
  c.set("isApiToken", true);
  c.set("tokenData", tokenData);
};

/** 程序化接口专用：仅接受有效的 Authorization: Bearer <API Token> */
export const apiTokenMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  c.header("Cache-Control", "no-store, private");
  const reject = () =>
    c.json(
      {
        success: false,
        error: "需要 API Token 授权（Authorization: Bearer <token>）",
        code: "API_TOKEN_REQUIRED",
      },
      401,
    );

  const apiToken = extractBearerToken(c.req.header("Authorization"));
  if (!apiToken) return reject();

  const result = store.validateApiToken(apiToken);
  if (!result.valid) return reject();

  applyApiTokenContext(c, result.tokenData);
  try {
    return await next();
  } finally {
    c.header("Cache-Control", "no-store, private");
  }
};

/** 后台会话鉴权：X-Auth-Username + X-Auth-Token，或者带 API Token 的请求转交 apiTokenMiddleware */
export const authMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const username = c.req.header("X-Auth-Username");
  const token = c.req.header("X-Auth-Token");
  const apiToken = extractBearerToken(c.req.header("Authorization"));

  if (apiToken) {
    return apiTokenMiddleware(c, next);
  }

  if (!username || !token) {
    return c.json({ success: false, error: "未提供认证信息" }, 401);
  }

  if (!store.validateToken(username, token)) {
    return c.json({ success: false, error: "认证信息无效或已过期" }, 401);
  }

  c.set("username", username);
  await next();
};

/** 管理员权限校验：API Token 视为管理员，普通会话账号要求 role === "admin" */
export const adminMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const isApiToken = c.get("isApiToken");

  if (isApiToken) {
    return await next();
  }

  const username = c.get("username");
  const user = store.users.get(username);

  if (!user || user.role !== "admin") {
    return c.json({ success: false, error: "权限不足" }, 403);
  }

  await next();
};
