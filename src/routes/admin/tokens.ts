import { Hono } from "hono";
import type { AppEnv } from "../../types/hono.ts";
import type { CreateApiTokenBody, UpdateApiTokenBody } from "../../types/requests.ts";
import store from "../../store/index.ts";
import { adminMiddleware, authMiddleware } from "../../middleware/auth.ts";

const tokensRouter = new Hono<AppEnv>();

// API Token 列表
tokensRouter.get("/", authMiddleware, adminMiddleware, async c => {
  const tokens = store.getApiTokens();
  return c.json({ success: true, data: tokens });
});

// 创建 API Token
tokensRouter.post("/", authMiddleware, adminMiddleware, async c => {
  const body = await c.req.json<CreateApiTokenBody>();
  const { name, permissions } = body;
  const operator = c.get("username");

  if (!name) {
    return c.json({ success: false, error: "Token名称不能为空" }, 400);
  }

  const result = await store.createApiToken(name, permissions || [], operator);
  return c.json(result);
});

// 单个 API Token 详情（不含明文 token）
tokensRouter.get("/:id", authMiddleware, adminMiddleware, async c => {
  const id = c.req.param("id");
  const token = store.getApiToken(id);
  if (!token) {
    return c.json({ success: false, error: "Token不存在" }, 404);
  }
  const { token: _, ...safeToken } = token;
  return c.json({ success: true, data: safeToken });
});

// 更新 API Token（名称 / 权限）
tokensRouter.put("/:id", authMiddleware, adminMiddleware, async c => {
  const id = c.req.param("id");
  const body = await c.req.json<UpdateApiTokenBody>();
  const operator = c.get("username");

  const result = await store.updateApiToken(id, body, operator);
  if (result.success) {
    const { token: _, ...safeToken } = result.data;
    return c.json({ success: true, data: safeToken });
  } else {
    return c.json(result, 400);
  }
});

// 删除 API Token
tokensRouter.delete("/:id", authMiddleware, adminMiddleware, async c => {
  const id = c.req.param("id");
  const operator = c.get("username");

  const result = await store.deleteApiToken(id, operator);
  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 404);
  }
});

export default tokensRouter;

