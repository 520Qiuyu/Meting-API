import { Hono } from "hono";
import type { AppEnv } from "../../types/hono.ts";
import type { AdminLoginBody } from "../../types/requests.ts";
import store from "../../store/index.ts";
import { authMiddleware } from "../../middleware/auth.ts";

const authRouter = new Hono<AppEnv>();

// 管理员登录（返回会话 token，启用 2FA 时需要验证码）
authRouter.post("/login", async c => {
  const body = await c.req.json<AdminLoginBody>();
  const { username, password, code } = body;

  if (!username || !password) {
    return c.json({ success: false, error: "用户名和密码不能为空" }, 400);
  }

  const result = await store.authenticateUser(username, password);

  if (result.success && result.require2FA) {
    if (!code) {
      return c.json({
        success: true,
        require2FA: true,
        data: { username: result.data.username, role: result.data.role },
      });
    }
    const twoFAResult = await store.verify2FALogin(username, code);
    if (twoFAResult.success) {
      return c.json(twoFAResult);
    } else {
      return c.json(twoFAResult, 400);
    }
  }

  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 401);
  }
});

// 退出登录，吊销当前会话
authRouter.post("/logout", authMiddleware, async c => {
  const username = c.get("username");
  if (username) {
    await store.logoutUser(username);
  }
  return c.json({ success: true });
});

// 校验登录态，返回当前用户名与角色
authRouter.get("/check", authMiddleware, async c => {
  const username = c.get("username");
  const user = store.users.get(username);
  return c.json({
    success: true,
    data: {
      username: user.username,
      role: user.role,
    },
  });
});

export default authRouter;
