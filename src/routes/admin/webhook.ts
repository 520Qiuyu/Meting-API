import { Hono } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { AppEnv } from "../../types/hono.ts";
import type { WebhookUpdateBody } from "../../types/requests.ts";
import cookieMonitor from "../../admin/cookie-monitor.js";
import store from "../../store/index.ts";
import { adminMiddleware, authMiddleware } from "../../middleware/auth.ts";

const webhookRouter = new Hono<AppEnv>();
const badRequest = 400 as ContentfulStatusCode;

// 读取 Webhook 配置
webhookRouter.get("/", authMiddleware, adminMiddleware, async c => {
  const config = store.getWebhookConfig();
  return c.json({ success: true, data: config });
});

// 保存 Webhook 配置（开关 / URL）
webhookRouter.put("/", authMiddleware, adminMiddleware, async c => {
  const body = await c.req.json<WebhookUpdateBody>();
  const operator = c.get("username");

  const result = await store.setWebhookConfig(body, operator);

  if (result.success) {
    return c.json(result);
  }
  return c.json(result, badRequest);
});

// 发送 Webhook 测试消息
webhookRouter.post("/test", authMiddleware, adminMiddleware, async c => {
  const result = await cookieMonitor.testWebhook();

  if (result.sent) {
    return c.json({ success: true, message: "Webhook测试消息已发送" });
  }
  return c.json({ success: false, error: result.error || "发送失败" }, badRequest);
});

export default webhookRouter;
