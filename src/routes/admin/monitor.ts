import { Hono } from "hono";
import type { MonitorUpdateBody } from "../../types/requests.ts";
import type { AppEnv } from "../../types/hono.ts";
import cookieMonitor from "../../admin/cookie-monitor.js";
import store from "../../store/index.ts";
import { adminMiddleware, authMiddleware } from "../../middleware/auth.ts";

const monitorRouter = new Hono<AppEnv>();

// 读取 Cookie 监测配置
monitorRouter.get("/", authMiddleware, adminMiddleware, async c => {
  const config = store.getMonitorConfig();
  return c.json({ success: true, data: config });
});

// 保存 Cookie 监测配置（开关 / 间隔）
monitorRouter.put("/", authMiddleware, adminMiddleware, async c => {
  const body = await c.req.json<MonitorUpdateBody>();
  const operator = c.get("username");

  const result = await store.setMonitorConfig(body, operator);

  if (result.success) {
    if (body.enabled !== undefined || body.interval !== undefined) {
      cookieMonitor.restart();
    }
    return c.json(result);
  } else {
    return c.json(result, 400);
  }
});

// 读取监测运行状态
monitorRouter.get("/status", authMiddleware, adminMiddleware, async c => {
  const status = cookieMonitor.getStatus();
  return c.json({ success: true, data: status });
});

// 立即执行一次 Cookie 监测
monitorRouter.post("/check", authMiddleware, adminMiddleware, async c => {
  const result = await cookieMonitor.checkNow();

  if (result.success) {
    return c.json({ success: true, message: "检查已完成" });
  } else {
    return c.json(result, 400);
  }
});

// 监测日志
monitorRouter.get("/logs", authMiddleware, adminMiddleware, async c => {
  const limit = parseInt(c.req.query("limit") || "100");
  const offset = parseInt(c.req.query("offset") || "0");
  const logs = store.getMonitorLogs(limit, offset);
  return c.json({ success: true, data: logs });
});

export default monitorRouter;
