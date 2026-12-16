import { Hono } from "hono";
import type { AppEnv } from "../../types/hono.ts";
import type { TwoFactorDisableBody, TwoFactorEnableBody } from "../../types/requests.ts";
import store from "../../store/index.ts";
import { authMiddleware } from "../../middleware/auth.ts";

const twofaRouter = new Hono<AppEnv>();

// 读取当前用户 2FA 状态
twofaRouter.get("/status", authMiddleware, async c => {
  const username = c.get("username");
  const status = store.get2FAStatus(username);
  return c.json({ success: true, data: status });
});

// 生成 2FA 密钥与绑定信息
twofaRouter.post("/setup", authMiddleware, async c => {
  const username = c.get("username");
  const result = store.setup2FA(username);
  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 400);
  }
});

// 校验验证码后启用 2FA
twofaRouter.post("/enable", authMiddleware, async c => {
  const body = await c.req.json<TwoFactorEnableBody>();
  const { code } = body;
  const username = c.get("username");

  if (!code) {
    return c.json({ success: false, error: "验证码不能为空" }, 400);
  }

  const result = await store.enable2FA(username, code);
  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 400);
  }
});

// 校验密码后关闭 2FA
twofaRouter.post("/disable", authMiddleware, async c => {
  const body = await c.req.json<TwoFactorDisableBody>();
  const { password } = body;
  const username = c.get("username");

  if (!password) {
    return c.json({ success: false, error: "密码不能为空" }, 400);
  }

  const result = await store.disable2FA(username, password);
  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 400);
  }
});

export default twofaRouter;
