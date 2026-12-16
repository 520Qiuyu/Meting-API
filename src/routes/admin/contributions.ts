import { Hono } from "hono";
import type { AppEnv } from "../../types/hono.ts";
import type { ContributeCookieBody, RevokeContributionBody } from "../../types/requests.ts";
import { validateCookie } from "../../admin/cookie-validator.js";
import store from "../../store/index.ts";
import { authMiddleware } from "../../middleware/auth.ts";
import { formatCookieForDisplay } from "../../utils/cookie.ts";

const contributionsRouter = new Hono<AppEnv>();

// 提交共享 Cookie（校验通过后入库，返回撤销凭证）
contributionsRouter.post("/contribute", authMiddleware, async c => {
  const body = await c.req.json<ContributeCookieBody>();
  const platform = String(body.platform || "")
    .trim()
    .toLowerCase();
  const cookie = String(body.cookie || "").trim();
  const provider = String(body.providerName || body.provider || "")
    .trim()
    .slice(0, 40);
  if (!["netease", "tencent", "qishui", "kugou"].includes(platform) || !cookie) {
    return c.json({ success: false, error: "平台或 Cookie 无效" }, 400);
  }
  const validation = await validateCookie(platform, cookie);
  if (!validation.valid) {
    return c.json({ success: false, error: validation.error || "账号验证失败" }, 400);
  }
  if (!validation.userInfo?.canPlayVip && !validation.userInfo?.isVip) {
    return c.json(
      {
        success: false,
        error:
          "这个账号暂时没有会员播放权益，暂时不能加入共享池；如果是在房间里绑定，仍然可以用来漫游哦～",
      },
      400,
    );
  }
  const userId = String(validation.userInfo?.userId || "").trim();
  const displayName = provider || "匿名用户";
  const revokeToken = String(body.revokeToken || "").trim();
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(revokeToken)) {
    return c.json({ success: false, error: "共享撤销令牌无效" }, 400);
  }
  const contributionKey = `${platform}:${userId || provider || "anonymous"}`;
  const legacyNote = `contribution:${contributionKey}`;
  const note = `首页共享 · ${displayName}`;
  const result = await store.addCookie(platform, cookie, note, displayName, false, {
    source: "contribution",
    contributionKey,
    legacyNote,
    providerName: displayName,
    contributionToken: revokeToken,
  });
  if (!result.success) return c.json(result, 400);
  return c.json({
    success: true,
    data: formatCookieForDisplay(result.data),
    revokeToken,
    updated: true,
    message: "共享成功，谢谢你帮大家点亮更多好歌 ♪",
  });
});

// 按撤销凭证删除共享 Cookie
contributionsRouter.post("/contributions/revoke", authMiddleware, async c => {
  const body = await c.req.json<RevokeContributionBody>();
  const token = String(body.revokeToken || "").trim();
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) {
    return c.json({ success: false, error: "撤销 ID 无效" }, 400);
  }
  const cookie = store
    .getCookies()
    .find(item => item.source === "contribution" && item.contributionToken === token);
  if (!cookie) return c.json({ success: false, error: "找不到对应的共享记录，可能已经取消" }, 404);
  const result = await store.deleteCookie(cookie.id, c.get("username"));
  return c.json(result, result.success ? 200 : 400);
});

// 共享 Cookie 列表
contributionsRouter.get("/contributions", authMiddleware, async c => {
  const limit = Math.max(1, Math.min(100, Number(c.req.query("limit")) || 20));
  const data = store
    .getCookies()
    .filter(
      cookie =>
        (cookie.source === "contribution" ||
          cookie.contributionKey ||
          String(cookie.note || "").startsWith("contribution:")) &&
        cookie.isValid !== false,
    )
    .slice(0, limit)
    .map(cookie => ({
      providerName: cookie.providerName || cookie.createdBy || "匿名用户",
      platform: cookie.platform,
      tier: cookie.userInfo?.isSvip || cookie.userInfo?.canPlaySvip ? "svip" : "vip",
      source: "homepage",
      updatedAt: cookie.updatedAt || cookie.createdAt || Date.now(),
    }));
  return c.json({ success: true, data });
});

export default contributionsRouter;
