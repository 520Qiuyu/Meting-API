import { Hono } from "hono";
import store from "../../store/index.ts";
import { adminMiddleware, authMiddleware } from "../../middleware/auth.ts";
import type { AppEnv } from "../../types/hono.ts";

const logsRouter = new Hono<AppEnv>();

// 接口日志（分页）
logsRouter.get("/api", authMiddleware, adminMiddleware, async c => {
  const limit = Math.max(1, Math.min(500, parseInt(c.req.query("limit") || "100")));
  const offset = Math.max(0, parseInt(c.req.query("offset") || "0"));
  return c.json({ success: true, data: store.getApiLogs(limit, offset) });
});

// 操作日志（分页）
logsRouter.get("/operation", authMiddleware, async c => {
  const limit = parseInt(c.req.query("limit") || "100");
  const offset = parseInt(c.req.query("offset") || "0");
  const logs = store.getLogs(limit, offset);
  return c.json({ success: true, data: logs });
});

export default logsRouter;

