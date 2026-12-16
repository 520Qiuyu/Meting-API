import nodeCrypto from "node:crypto";
import { getQualityRequirement } from "../quality.js";
import type { CookieFormatValidationResult, CookieSelectionCandidate } from "../types/store.ts";

/** 接口错误码到日志分类的映射。 */
const API_LOG_CATEGORIES: Record<string, string> = {
  URL_EMPTY_RESULT: "url_failover",
  URL_ACCOUNT_FAILED: "url_failover",
  URL_FAILOVER_FAILED: "url_failover",
  URL_VERIFICATION_REQUIRED: "verification",
  MUSIC_URL_UNAVAILABLE: "url_failure",
  MUSIC_VERIFICATION_REQUIRED: "verification",
  UPSTREAM_TIMEOUT: "upstream",
  UPSTREAM_REQUEST_FAILED: "upstream",
  MUSIC_ACCOUNT_INVALID: "account",
  MUSIC_ACCOUNT_UNAVAILABLE: "account",
};

/** 根据错误码或 HTTP 状态推导接口日志分类。 */
export const getApiLogCategory = (code?: string, status?: unknown): string =>
  (code && API_LOG_CATEGORIES[code]) || (Number(status) >= 500 ? "upstream" : "request");

/** 从任意异常中提取可展示的错误文本。 */
export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** Cookie 列表的平台展示顺序。 */
const COOKIE_PLATFORM_ORDER: Record<string, number> = {
  netease: 0,
  tencent: 1,
  kugou: 2,
  qishui: 3,
};

/** 获取平台展示排序值，未知平台排在最后。 */
export const getCookiePlatformRank = (platform: string): number =>
  COOKIE_PLATFORM_ORDER[platform] ?? Number.MAX_SAFE_INTEGER;

/** 判断 Cookie 当前是否可参与请求。 */
export const isCookieAvailable = (cookie: CookieSelectionCandidate): boolean =>
  cookie.isActive !== false &&
  cookie.isValid !== false &&
  !(cookie.platform === "tencent" && Number(cookie.tencentCooldownUntil) > Date.now());

/** 判断 Cookie 当前是否可用于 FM 选号。 */
export const isFmCookieAvailable = (cookie: CookieSelectionCandidate): boolean =>
  isCookieAvailable(cookie) && Number(cookie.fmCooldownUntil || 0) <= Date.now();

/** 判断 Cookie 是否来自首页共享池。 */
export const isContributionCookie = (cookie?: CookieSelectionCandidate | null): boolean =>
  cookie?.source === "contribution" ||
  Boolean(cookie?.contributionKey) ||
  String(cookie?.note || "").startsWith("contribution:");

/** 判断 Cookie 是否具备 SVIP 权益。 */
export const cookieHasSvip = (cookie?: CookieSelectionCandidate | null): boolean =>
  Boolean(
    cookie?.userInfo?.isSvip ||
    cookie?.userInfo?.canPlaySvip ||
    (Number(cookie?.userInfo?.svipType) || 0) > 0,
  );

/** 判断 Cookie 是否具备任意会员权益。 */
export const cookieHasMembership = (cookie?: CookieSelectionCandidate | null): boolean =>
  Boolean(cookieHasSvip(cookie) || cookie?.userInfo?.isVip || cookie?.userInfo?.canPlayVip);

/** 计算账号优先级：共享 SVIP > 基础账号 > 共享普通账号。 */
export const rankActiveCookie = (cookie: CookieSelectionCandidate): number => {
  // Shared SVIP outranks every global/base account. Otherwise the base
  // Meting account outranks contributed VIP/free accounts.
  if (cookieHasSvip(cookie)) return 300;
  if (!isContributionCookie(cookie)) return 200;
  return 100;
};

/** 按优先级与更新时间选出最合适的可用 Cookie。 */
export const selectActiveCookie = <T extends CookieSelectionCandidate>(cookies: T[]): T | null =>
  [...cookies].sort((a, b) => {
    const rank = rankActiveCookie(b) - rankActiveCookie(a);
    if (rank) return rank;
    return Number(b.updatedAt || b.createdAt || 0) - Number(a.updatedAt || a.createdAt || 0);
  })[0] || null;

/** 从候选 Cookie 中随机选择一个。 */
export const selectRandomCookie = <T extends CookieSelectionCandidate>(cookies: T[]): T | null => {
  const available = [...cookies];
  return available.length ? available[Math.floor(Math.random() * available.length)] : null;
};

/** 优先选择 FM 专属账号，否则回退到普通选号。 */
export const selectFmCookie = <T extends CookieSelectionCandidate>(cookies: T[]): T | null => {
  const priorityCookie = cookies.find(cookie => cookie.fmPriority);
  return priorityCookie || selectActiveCookie(cookies);
};

/** 判断 Cookie 是否满足指定音质的会员要求。 */
export const cookieCanPlayRequirement = (
  cookie: CookieSelectionCandidate | null | undefined,
  requirement: string,
): boolean => {
  if (!cookie?.userInfo || requirement === "免费") return true;
  const info = cookie.userInfo;
  const canSvip = Boolean(
    info.canPlaySvip ||
    info.isSvip ||
    (Number(info.svipType) || 0) > 0 ||
    String(info.vipStage || info.vip_stage || "").toLowerCase() === "svip",
  );
  if (requirement === "SVIP") return canSvip;
  return canSvip || Boolean(info.canPlayVip || info.isVip);
};

/** 按音质要求、平台和 FM 偏好选择可播放的 Cookie。 */
export const selectCookieForQuality = <T extends CookieSelectionCandidate>(
  cookies: T[],
  quality: string | undefined,
  platform: string,
  preferFm = false,
): T | null => {
  // 所有播放链接请求仅使用已确认具备会员权益的账号，非会员仍可获取漫游列表
  const available = [...cookies].filter(
    cookie =>
      isCookieAvailable(cookie) && cookie.userInfo && cookieCanPlayRequirement(cookie, "VIP"),
  );
  if (!available.length) return null;
  const requirement = getQualityRequirement(quality, platform);
  const fmCookie = preferFm ? selectFmCookie(available) : null;
  if (fmCookie && cookieCanPlayRequirement(fmCookie, requirement)) return fmCookie;
  const eligible = available.filter(cookie => cookieCanPlayRequirement(cookie, requirement));
  return selectRandomCookie(eligible);
};

/** 优先使用显式传入的 Cookie，否则回退到存储的 Cookie。 */
export const selectRequestCookie = (
  explicitCookie: unknown,
  storedCookie?: CookieSelectionCandidate | null,
): string => String(explicitCookie || "").trim() || storedCookie?.cookie || "";

/** 计算后台账户密码的兼容哈希。 */
export const hashPassword = (password: string): string => {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return hash.toString(16);
};

/** 生成时间戳加随机段的数据记录 ID。 */
export const generateId = (): string =>
  Date.now().toString(36) + Math.random().toString(36).substr(2, 9);

/** 校验各平台 Cookie 是否包含必要的登录字段。 */
export const validateCookieFormat = (
  platform: string | null | undefined,
  cookieData: unknown,
): CookieFormatValidationResult => {
  if (!platform || !["netease", "tencent", "qishui", "kugou"].includes(platform)) {
    return { valid: false, error: "无效的平台类型" };
  }

  if (!cookieData || typeof cookieData !== "string") {
    return { valid: false, error: "Cookie数据不能为空" };
  }

  if (cookieData.length < 10) {
    return { valid: false, error: "Cookie数据格式不正确" };
  }

  if (platform === "netease") {
    if (!cookieData.includes("MUSIC_U") && !cookieData.includes("MUSIC_A")) {
      return { valid: false, error: "网易云音乐Cookie需要包含MUSIC_U或MUSIC_A" };
    }
  }

  if (platform === "tencent") {
    if (!cookieData.includes("uin") && !cookieData.includes("qqmusic_key")) {
      return { valid: false, error: "QQ音乐Cookie需要包含uin或qqmusic_key" };
    }
  }

  if (platform === "qishui") {
    if (
      !/(?:^|;\s*)(?:sessionid|sessionid_ss|sid_guard|uid_tt|passport_csrf_token)=/i.test(
        cookieData,
      )
    ) {
      return { valid: false, error: "汽水音乐 Cookie 需要包含 sessionid 等登录字段" };
    }
  }

  if (platform === "kugou") {
    if (!/(?:^|;\s*)token=/i.test(cookieData) || !/(?:^|;\s*)userid=/i.test(cookieData)) {
      return { valid: false, error: "酷狗音乐 Cookie 需要同时包含 token 和 userid 登录字段" };
    }
  }

  return { valid: true };
};

/** 将 Base32 密钥解码为字节缓冲区。 */
const base32Decode = (str: string): Buffer => {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  str = str.replace(/=+$/, "");
  const bytes = [];
  let buffer = 0,
    bitsLeft = 0;
  for (let i = 0; i < str.length; i++) {
    const val = alphabet.indexOf(str[i].toUpperCase());
    if (val === -1) continue;
    buffer = (buffer << 5) | val;
    bitsLeft += 5;
    if (bitsLeft >= 8) {
      bitsLeft -= 8;
      bytes.push((buffer >> bitsLeft) & 0xff);
    }
  }
  return Buffer.from(bytes);
};

/** 生成 2FA 设置用的随机 Base32 密钥。 */
export const generateSecret = (): string => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let secret = "";
  const bytes = nodeCrypto.randomBytes(20);
  for (let i = 0; i < 16; i++) {
    secret += chars[bytes[i] % chars.length];
  }
  return secret;
};

/** 按指定时间计数器生成 6 位 TOTP 验证码。 */
export const generateTOTPForCounter = (secret: string, counter: number): string => {
  const key = base32Decode(secret);
  const counterBytes = Buffer.alloc(8);
  counterBytes.writeUInt32BE(0, 0);
  counterBytes.writeUInt32BE(counter, 4);
  const hmac = nodeCrypto.createHmac("sha1", key).update(counterBytes).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  const otp = binary % 1000000;
  return otp.toString().padStart(6, "0");
};

/** 生成当前时间窗口的 6 位 TOTP 验证码。 */
export const generateTOTP = (secret: string): string => {
  const counter = Math.floor(Date.now() / 1000 / 30);
  return generateTOTPForCounter(secret, counter);
};

/** 判断指定平台的音质档位是否需要 SVIP。 */
export const isQualityRequiresSvip = (quality: string | undefined, platform: string): boolean => {
  if (!quality) return false;

  const qualityLower = String(quality).toLowerCase();

  // 网易云音乐 SVIP 音质
  if (platform === "netease") {
    return ["sky", "jymaster", "dolby"].includes(qualityLower);
  }

  // QQ 音乐 SVIP（超级会员）音质
  if (platform === "tencent") {
    return ["atmos", "master"].includes(qualityLower);
  }

  // 汽水音乐 SVIP 音质
  if (platform === "qishui") {
    return ["flac", "lossless", "studio", "atmos"].includes(qualityLower);
  }

  // 酷狗音乐 SVIP 音质
  if (platform === "kugou") {
    return [
      "hires",
      "atmos",
      "master",
      "viper_atmos",
      "viper_tape",
      "viper_clear",
      "viper_hifi",
      "acappella",
      "multitrack",
    ].includes(qualityLower);
  }

  return false;
};

/** 校验 Webhook 地址是否为合法的 HTTP(S) URL。 */
export const isValidWebhookUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    return ["http:", "https:"].includes(parsed.protocol);
  } catch {
    return false;
  }
};

/** 解析 32 字节 base64 或 64 位 hex 的 Cookie 加密密钥。 */
export const parseCookieEncryptionKey = (value: unknown): Buffer | null => {
  const raw = String(value || "").trim();
  if (!raw) return null;
  if (/^[a-f\d]{64}$/i.test(raw)) return Buffer.from(raw, "hex");
  try {
    const decoded = Buffer.from(raw, "base64");
    return decoded.length === 32 ? decoded : null;
  } catch {
    return null;
  }
};

