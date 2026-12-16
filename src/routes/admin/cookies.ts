import { Hono } from "hono";
import type { AppEnv } from "../../types/hono.ts";
import type {
  CreateCookieBody,
  TencentVerificationPointerBody,
  UpdateCookieBody,
  ValidateCookieBody,
} from "../../types/requests.ts";
import cookieMonitor from "../../admin/cookie-monitor.js";
import { validateCookie } from "../../admin/cookie-validator.js";
import store from "../../store/index.ts";
import { adminMiddleware, authMiddleware } from "../../middleware/auth.ts";
import { get_song_url, getTencentVerification } from "../../providers/tencent/song.js";
import { closeTencentVerification, getTencentVerificationFrame, sendTencentVerificationPointer, startTencentVerification } from "../../providers/tencent/verification.js";
import { formatCookieForDisplay } from "../../utils/cookie.ts";

const cookiesRouter = new Hono<AppEnv>();

// Cookie 列表（含展示用的预览字段）
cookiesRouter.get("/", authMiddleware, async c => {
  const platform = c.req.query("platform");
  const cookies = store.getCookies(platform).map(formatCookieForDisplay);
  return c.json({ success: true, data: cookies });
});

// 等待 QQ 音乐滑块验证的 Cookie 列表
cookiesRouter.get("/tencent-verifications", authMiddleware, adminMiddleware, c => {
  const data = store.getCookies("tencent").flatMap(account => {
    const {
      id,
      cookie,
      userInfo,
      tencentVerificationSongmid,
      lastFailedSongmid,
      urlErrorCount,
      tencentSliderCount,
      tencentCooldownUntil,
    } = account;
    const pending = getTencentVerification(cookie);
    // 只有仍然有效的滑块信号才进入待处理列表：内存里的官方挑战，或尚未到期的冷却窗口。
    // 冷却过期后账号已回到普通轮换；后续请求没再要求滑块，就不该继续挂在顶部提示里。
    const cooling =
      Boolean(tencentVerificationSongmid) && Number(tencentCooldownUntil) > Date.now();
    if (!pending && !cooling) return [];
    const { note } = formatCookieForDisplay(account);
    return [
      {
        id,
        note: note || "",
        nickname: userInfo?.nickname || "",
        accountId: String(
          userInfo?.userId || cookie.match(/(?:^|;)\s*(?:uin|wxuin)=([^;]+)/)?.[1]?.trim() || "",
        ),
        songmid: pending?.songmid || tencentVerificationSongmid || lastFailedSongmid || "",
        confirmed: Boolean(pending || tencentVerificationSongmid),
        urlErrorCount: Number(urlErrorCount) || 0,
        tencentSliderCount: Number(tencentSliderCount) || 0,
        tencentCooldownUntil: Number(tencentCooldownUntil) || 0,
      },
    ];
  });
  c.header("Cache-Control", "no-store");
  return c.json({ success: true, data });
});

// 启动 QQ 音乐滑块验证
cookiesRouter.post("/:id/verification/start", authMiddleware, adminMiddleware, async c => {
  const id = c.req.param("id");
  const cookie = store.getCookie(id);
  if (cookie?.platform !== "tencent")
    return c.json({ success: false, error: "QQ 音乐 Cookie 不存在" }, 404);
  let pending = getTencentVerification(cookie.cookie);
  if (!pending) {
    if (!cookie.tencentVerificationSongmid)
      return c.json({ success: false, error: "当前账号无需验证" }, 400);
    const songmid = cookie.tencentVerificationSongmid || cookie.lastFailedSongmid;
    if (!/^[A-Za-z0-9]{1,64}$/.test(songmid))
      return c.json({ success: false, error: "请输入需要播放的 QQ 音乐歌曲 ID" }, 400);
    console.warn(
      "[tencent] verification start",
      JSON.stringify({ cookieId: id, songmid, quality: "standard" }),
    );
    try {
      const data = await get_song_url(songmid, cookie.cookie, {
        quality: "standard",
        verificationProbe: true,
      });
      if (data?.url) {
        await store.recordCookieUrlSuccess(id);
        return c.json({ success: false, error: "播放链接已恢复，无需滑块验证" }, 400);
      }
      pending = getTencentVerification(cookie.cookie);
      if (!pending && data?.verificationRequired) {
        await store.recordCookieUrlFailure(id, songmid, true);
        return c.json(
          {
            success: false,
            error: `QQ 音乐要求验证，但未提供可用的官方验证地址（歌曲 ${songmid}）`,
          },
          400,
        );
      }
      if (!pending) {
        // 探测确认 QQ 当前没有滑块要求：清掉残留标记，顶部列表随即移除该账号，
        // 不再让它长期占位并反复弹出误导性的「未返回滑块验证」提示。
        await store.clearTencentSliderState(id);
        return c.json(
          {
            success: false,
            error: `该账号当前未要求滑块验证，已从待处理列表移除（歌曲 ${songmid} 获取失败，可能是歌曲权限问题）`,
          },
          400,
        );
      }
    } catch {
      return c.json({ success: false, error: "QQ 音乐验证请求失败，请稍后重试" }, 502);
    }
  }
  try {
    await startTencentVerification(id, cookie.cookie, pending.validUrl);
    return c.json({ success: true });
  } catch {
    return c.json(
      { success: false, error: "服务端验证浏览器启动失败，请确认已安装 Chrome/Chromium" },
      502,
    );
  }
});

// 获取 QQ 音乐滑块验证 iframe
cookiesRouter.get("/:id/verification/frame", authMiddleware, adminMiddleware, async c => {
  try {
    const image = await getTencentVerificationFrame(c.req.param("id"));
    return new Response(image, {
      headers: { "Content-Type": "image/webp", "Cache-Control": "no-store" },
    });
  } catch {
    return c.json({ success: false, error: "验证窗口已关闭" }, 404);
  }
});

// 向 QQ 音乐滑块验证 iframe 发送指针事件
cookiesRouter.post("/:id/verification/pointer", authMiddleware, adminMiddleware, async c => {
  try {
    await sendTencentVerificationPointer(
      c.req.param("id"),
      await c.req.json<TencentVerificationPointerBody>(),
    );
    return c.json({ success: true });
  } catch {
    return c.json({ success: false, error: "验证窗口或鼠标事件无效" }, 400);
  }
});

// 关闭 QQ 音乐滑块验证
cookiesRouter.post("/:id/verification/close", authMiddleware, adminMiddleware, async c => {
  await closeTencentVerification(c.req.param("id"));
  return c.json({ success: true });
});

// 滑块验证后重试获取播放地址
cookiesRouter.post("/:id/retry-play", authMiddleware, adminMiddleware, async c => {
  const cookie = store.getCookie(c.req.param("id"));
  if (cookie?.platform !== "tencent")
    return c.json({ success: false, error: "QQ 音乐 Cookie 不存在" }, 404);
  const pending = getTencentVerification(cookie.cookie);
  const songmid = pending?.songmid || cookie.tencentVerificationSongmid || cookie.lastFailedSongmid;
  if (!songmid) return c.json({ success: false, error: "请输入歌曲 ID 并先打开滑块验证" }, 400);
  try {
    const data = await get_song_url(songmid, cookie.cookie, { quality: "standard" });
    if (data?.url) {
      await store.recordCookieUrlSuccess(cookie.id);
      await closeTencentVerification(cookie.id);
    } else
      await store.recordCookieUrlFailure(cookie.id, songmid, Boolean(data?.verificationRequired));
    return c.json({
      success: Boolean(data?.url),
      error: data?.url ? undefined : "仍需验证，请确认滑块已完成后重试",
    });
  } catch {
    return c.json({ success: false, error: "播放重试失败，请稍后再试" }, 502);
  }
});

// 单个 Cookie 详情
cookiesRouter.get("/:id", authMiddleware, async c => {
  const id = c.req.param("id");
  const cookie = store.getCookie(id);

  if (!cookie) {
    return c.json({ success: false, error: "Cookie不存在" }, 404);
  }

  return c.json({ success: true, data: formatCookieForDisplay(cookie) });
});

// 新增 Cookie（skipValidation 可跳过上线校验）
cookiesRouter.post("/", authMiddleware, async c => {
  const body = await c.req.json<CreateCookieBody>();
  const { platform, cookie, note, skipValidation } = body;
  const username = c.get("username");

  const result = await store.addCookie(platform, cookie, note, username, skipValidation);

  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 400);
  }
});

// 更新 Cookie
cookiesRouter.put("/:id", authMiddleware, async c => {
  const id = c.req.param("id");
  const body = await c.req.json<UpdateCookieBody>();
  const username = c.get("username");
  const { skipValidation, ...updates } = body;

  const result = await store.updateCookie(id, updates, username, skipValidation);

  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 400);
  }
});

// 删除 Cookie
cookiesRouter.delete("/:id", authMiddleware, async c => {
  const id = c.req.param("id");
  const username = c.get("username");

  const result = await store.deleteCookie(id, username);

  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 404);
  }
});

// 在线验证单个 Cookie
cookiesRouter.post("/:id/verify", authMiddleware, async c => {
  const id = c.req.param("id");
  const username = c.get("username");

  const result = await store.verifyCookie(id, username);

  if (result.success) {
    return c.json(result);
  } else {
    return c.json(result, 404);
  }
});

// 刷新 Cookie（仅 QQ 音乐）
cookiesRouter.post("/:id/refresh", authMiddleware, async c => {
  const id = c.req.param("id");
  const cookie = store.getCookie(id);
  if (!cookie) {
    return c.json({ success: false, error: "Cookie不存在" }, 404);
  }
  if (cookie.platform !== "tencent") {
    return c.json({ success: false, error: "仅支持QQ音乐Cookie刷新" }, 400);
  }

  const refreshResult = await cookieMonitor.refreshTencentCookie(cookie);
  if (refreshResult.success) {
    return c.json({
      success: true,
      message: "Cookie刷新成功",
      data: { id: cookie.id },
    });
  }
  return c.json(
    {
      success: false,
      error: refreshResult.error || "Cookie刷新失败",
    },
    400,
  );
});

// 校验 Cookie 是否有效（不保存）
cookiesRouter.post("/validate", authMiddleware, async c => {
  const body = await c.req.json<ValidateCookieBody>();
  const { platform, cookie } = body;

  if (!platform || !cookie) {
    return c.json({ success: false, error: "平台和Cookie数据不能为空" }, 400);
  }

  const result = await validateCookie(platform, cookie);
  return c.json({ success: true, data: result });
});

export default cookiesRouter;
