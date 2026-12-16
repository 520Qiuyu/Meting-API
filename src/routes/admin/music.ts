import { Hono } from "hono";
import type { AppEnv } from "../../types/hono.ts";
import type { RoomFmBody } from "../../types/requests.ts";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { apiTokenMiddleware } from "../../middleware/auth.ts";
import Providers from "../../providers/index.js";
import { wrapQishuiPlayPayload } from "../../providers/qishui/audio.js";
import { musicFailure } from "../../service/music-errors.js";
import { parseNeteasePagination } from "../../service/netease-pagination.js";

const musicRouter = new Hono<AppEnv>();

// 房间私有账号取链（API Token 鉴权，Cookie 走 X-OpenMusic-Cookie 请求头）
musicRouter.get("/openmusic", apiTokenMiddleware, async c => {
  const server = String(c.req.query("server") || "")
    .trim()
    .toLowerCase();
  const type = String(c.req.query("type") || "")
    .trim()
    .toLowerCase();
  const id = String(c.req.query("id") || "").trim();
  const cookie = String(c.req.header("X-OpenMusic-Cookie") || "").trim();
  const providers = new Providers();
  const provider = providers.get(server);
  if (!provider || !provider.support_type.includes(type)) {
    return c.json(
      { success: false, error: "房间私有接口参数无效", code: "INVALID_MUSIC_REQUEST" },
      400,
    );
  }
  if (!cookie)
    return c.json(
      { success: false, error: "房间音源登录凭证为空", code: "MUSIC_COOKIE_REQUIRED" },
      400,
    );
  c.set("apiLogContext", { platform: server });
  const pagination = parseNeteasePagination(c.req.query(), server, type);
  if (pagination === null) {
    return c.json(
      {
        success: false,
        error: "分页参数不合法：limit 为 1-100，page 从 1 开始，offset 从 0 开始",
        code: "INVALID_PAGINATION",
      },
      400,
    );
  }
  try {
    let data = await provider.handle(type, id, cookie, {
      quality: c.req.query("quality"),
      ...pagination,
    });
    if (server === "qishui" && type === "url" && data?.url && data?.auth) {
      data = wrapQishuiPlayPayload(c, data);
    }
    if (type === "url" && (!data || (typeof data === "object" && !data.url))) {
      const verification = data?.verificationRequired === true;
      return c.json(
        {
          success: false,
          code: verification ? "MUSIC_VERIFICATION_REQUIRED" : "MUSIC_URL_UNAVAILABLE",
          error: verification ? "音乐账号需要完成官方验证" : "no url",
        },
        verification ? 422 : 403,
      );
    }
    if (type === "url" && data && typeof data === "object") {
      return c.json({ ...data, loudness: data.loudness || null });
    }
    return c.json(data);
  } catch (error) {
    const { status, ...failure } = musicFailure(error, server);
    return c.json(failure, status as ContentfulStatusCode);
  }
});

// 房间私有账号私人漫游（API Token 鉴权，Cookie 走请求体）
musicRouter.post("/fm", apiTokenMiddleware, async c => {
  const body = await c.req.json<RoomFmBody>();
  const platform = String(body.platform || "netease")
    .trim()
    .toLowerCase();
  const cookie = String(body.cookie || "").trim();
  const mode = String(body.mode || "").trim();
  const excludeIds = new Set(
    Array.isArray(body.excludeIds)
      ? body.excludeIds.map(id => String(id).trim()).filter(Boolean)
      : [],
  );
  if (!["netease", "tencent", "qishui", "kugou"].includes(platform) || !cookie) {
    return c.json(
      { success: false, error: "漫游平台或登录凭证无效", code: "INVALID_FM_REQUEST" },
      400,
    );
  }
  c.set("apiLogContext", { platform });
  const provider = new Providers().get(platform);
  if (!provider?.support_type?.includes("fm")) {
    return c.json({ success: false, error: "该平台暂不支持漫游", code: "FM_NOT_SUPPORTED" }, 400);
  }
  try {
    for (let batch = 0; batch < (platform === "qishui" ? 3 : 1); batch += 1) {
      const data = await provider.handle("fm", mode, cookie);
      if (platform !== "qishui")
        return c.json({ success: true, data: Array.isArray(data) ? data : [] });
      if (!Array.isArray(data) || !data.length) continue;
      const candidates = [...data]
        .filter(song => !excludeIds.has(String(song?.id || "").trim()))
        .sort(() => Math.random() - 0.5);
      if (candidates.length) return c.json({ success: true, data: candidates });
    }
    return c.json({ success: true, data: [] });
  } catch (error) {
    const { status, ...failure } = musicFailure(error, platform);
    console.warn("[Admin FM] 上游请求失败", JSON.stringify({ platform, code: failure.code }));
    return c.json({ ...failure, data: [] }, status as ContentfulStatusCode);
  }
});

export default musicRouter;
