import { Hono } from "hono";
import type { AppEnv } from "../../types/hono.ts";
import type { AdminPathBody, FmPriorityBody, QishuiSignerBody } from "../../types/requests.ts";
import store from "../../store/index.ts";
import { adminMiddleware, authMiddleware } from "../../middleware/auth.ts";

const configRouter = new Hono<AppEnv>();

// 读取后台配置
configRouter.get("/", authMiddleware, adminMiddleware, async c => {
  const config = store.getConfig();
  return c.json({ success: true, data: config });
});

// 保存汽水签名服务地址
configRouter.put("/qishui-signer", authMiddleware, adminMiddleware, async c => {
  const body = await c.req.json<QishuiSignerBody>();
  const result = await store.setQishuiSignerUrl(body?.url, c.get("username"));
  return c.json(result, result.success ? 200 : 400);
});

// 设置各平台的 FM 优先账号
configRouter.put("/fm-priority", authMiddleware, adminMiddleware, async c => {
  const body = await c.req.json<FmPriorityBody>();
  const result = await store.setFmPriorityCookie(body?.platform, body?.cookieId, c.get("username"));
  return c.json(result, result.success ? 200 : 400);
});

// 修改后台访问路径
configRouter.put("/admin-path", authMiddleware, adminMiddleware, async c => {
  const body = await c.req.json<AdminPathBody>();
  const { adminPath } = body;
  const operator = c.get("username");

  const result = await store.setAdminPath(adminPath, operator);

  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 400);
  }
});

export default configRouter;
