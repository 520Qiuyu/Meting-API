import { Hono } from "hono";
import type { Context } from "hono";
import type { AppEnv } from "../../types/hono.ts";
import type {
  QishuiSecondVerifyRequestBody,
  QishuiSecondVerifySessionBody,
  QrCheckBody,
  QrCreateBody,
} from "../../types/requests.ts";
import store from "../../store/index.ts";
import { authMiddleware } from "../../middleware/auth.ts";
import { qishuiVerifyAuth } from "../../middleware/qishui-verify-auth.ts";
import { checkKugouQrSession, createKugouQrSession } from "../../providers/kugou/qr_login.js";
import { checkNeteaseQrSession, createNeteaseQrSession } from "../../providers/netease/qr_login.js";
import {
  checkQishuiQr,
  completeQishuiSecondVerify,
  createQishuiQr,
  getQishuiSecondVerifyAsset,
  requestQishuiSecondVerify,
} from "../../providers/qishui/qr.js";
import { checkTencentQrSession, createTencentQrSession } from "../../providers/tencent/qr_login.js";

const qrRouter = new Hono<AppEnv>();

const handleQishuiVerifyRequest = async (c: Context<AppEnv>) => {
  try {
    const body = await c.req.json<QishuiSecondVerifyRequestBody>();
    const data = await requestQishuiSecondVerify(body.key || body.token, body.request || {});
    return c.json({ success: true, data });
  } catch (error) {
    return c.json({ success: false, error: error?.message || "汽水验证请求失败" }, 502);
  }
};

// 创建扫码登录会话（网易云 / QQ / 汽水 / 酷狗）
qrRouter.post("/create", authMiddleware, async c => {
  const body = await c.req.json<QrCreateBody>();
  const platform = String(body.platform || "")
    .trim()
    .toLowerCase();
  try {
    const apiMap = {
      qishui: createQishuiQr,
      netease: createNeteaseQrSession,
      tencent: createTencentQrSession,
      kugou: createKugouQrSession,
    };
    const data = apiMap[platform] ? await apiMap[platform]() : null;
    if (!data) return c.json({ success: false, error: "不支持的扫码平台" }, 400);
    return c.json({ success: true, data });
  } catch (error) {
    console.error(`[QR] ${platform || "unknown"} 创建失败:`, error?.message || error);
    return c.json(
      {
        success: false,
        code: error?.code || "QISHUI_QR_CREATE_FAILED",
        error: error?.message || "汽水音乐二维码生成失败",
      },
      502,
    );
  }
});

// 汽水二次验证的静态资源（React、腾讯安全 SDK 等）。
// 这些文件不含任何密钥。iframe 现在与后台同源，但子资源由 iframe 直接发起，
// 不会携带管理端的 X-Auth-Token，因此保持公开可读、仅靠白名单限制文件名；
// 真正的安全边界是下面带 key 校验的 bridge 路由。
// 汽水验证 iframe 的静态资源
qrRouter.get("/qishui/security/:asset", async c => {
  try {
    const asset = getQishuiSecondVerifyAsset(c.req.param("asset"));
    return new Response(asset.body, {
      headers: { "Content-Type": asset.contentType, "Cache-Control": "no-store" },
    });
  } catch (error) {
    return c.json({ success: false, error: error?.message || "汽水验证资源不存在" }, 404);
  }
});

// 汽水二次验证请求（旧路径，保留兼容）
qrRouter.post("/qishui/request", qishuiVerifyAuth, handleQishuiVerifyRequest);

// security_host.html 以 bridgeRoot 为前缀拼接，会请求 /verify/request；
// 与 openmusic 使用的 /qishui/request 保持两条路径共存。
// 汽水二次验证请求（security_host 使用）
qrRouter.post("/qishui/verify/request", qishuiVerifyAuth, handleQishuiVerifyRequest);

// 初始化汽水二次验证
qrRouter.post("/qishui/verify/start", qishuiVerifyAuth, async c => {
  try {
    const body = await c.req.json<QishuiSecondVerifySessionBody>();
    const result = await checkQishuiQr(body.key || body.token);
    if (result?.status !== "second_verify")
      return c.json({ success: false, error: "当前会话不需要二次验证" }, 400);
    return c.json({ success: true, data: result.secondVerify });
  } catch (error) {
    return c.json({ success: false, error: error?.message || "汽水二次验证初始化失败" }, 502);
  }
});

// 完成汽水二次验证
qrRouter.post("/qishui/verify/complete", qishuiVerifyAuth, async c => {
  try {
    const body = await c.req.json<QishuiSecondVerifySessionBody>();
    return c.json({
      success: true,
      data: await completeQishuiSecondVerify(body.key || body.token),
    });
  } catch (error) {
    return c.json({ success: false, error: error?.message || "汽水二次验证完成失败" }, 502);
  }
});

// 查询扫码状态
qrRouter.post("/check", authMiddleware, async c => {
  const body = await c.req.json<QrCheckBody>();
  const platform = String(body.platform || "")
    .trim()
    .toLowerCase();
  try {
    const apiMap = {
      qishui: () => checkQishuiQr(body.key || body.token),
      netease: () => checkNeteaseQrSession(body.key || body.token),
      tencent: () => checkTencentQrSession({ qrsig: body.qrsig || body.key }),
      kugou: () => checkKugouQrSession(body.key || body.token),
    };
    const data = apiMap[platform] ? await apiMap[platform]() : null;
    if (!data) return c.json({ success: false, error: "不支持的扫码平台" }, 400);
    return c.json({ success: true, data });
  } catch (error) {
    return c.json(
      {
        success: false,
        code: error?.code || "QISHUI_QR_CHECK_FAILED",
        error: error?.message || "汽水音乐扫码状态查询失败",
      },
      502,
    );
  }
});

export default qrRouter;

