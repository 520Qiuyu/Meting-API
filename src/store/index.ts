import nodeCrypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { validateCookie as validateCookieOnline } from "../admin/cookie-validator.js";
import config from "../config.ts";
import { getQualityRequirement } from "../quality.js";
import type { AppPlatform } from "../types/app.ts";
import type {
  AddUserInput,
  ApiLogInput,
  ApiLogRecord,
  ApiTokenRecord,
  ApiTokenSummary,
  ApiTokenUpdateInput,
  AuthenticationResult,
  CookieFormatValidationResult,
  CookieMetadata,
  CookieUpdateInput,
  CookieValidationData,
  LoginLock,
  MonitorConfig,
  MonitorConfigInput,
  MonitorLogInput,
  MonitorLogRecord,
  OperationLog,
  PublicStoreConfig,
  PublicUser,
  SecurityFileData,
  Setup2FAData,
  StoreConfig,
  StoreResult,
  StoredCookie,
  TwoFactorStatus,
  UpdateUserInput,
  UserRecord,
  UserRole,
  ValidatedApiToken,
  WebhookConfig,
  WebhookConfigInput,
} from "../types/store.ts";
import {
  isQualityRequiresSvip as checkQualityRequiresSvip,
  isValidWebhookUrl as checkWebhookUrl,
  cookieCanPlayRequirement,
  cookieHasMembership,
  generateId as createId,
  errorMessage,
  generateSecret,
  generateTOTP,
  generateTOTPForCounter,
  getApiLogCategory,
  getCookiePlatformRank,
  hashPassword as hashPasswordValue,
  isCookieAvailable,
  isFmCookieAvailable,
  parseCookieEncryptionKey as parseCookieKey,
  selectActiveCookie,
  selectCookieForQuality,
  selectFmCookie,
  selectRandomCookie,
  validateCookieFormat as validateCookieFormatValue,
} from "../utils/store.ts";
export { rankActiveCookie, selectRequestCookie } from "../utils/store.ts";
export { selectActiveCookie, selectCookieForQuality, selectFmCookie, selectRandomCookie };

/** 数据持久化目录，可通过 DATA_DIR 环境变量覆盖。 */
const DATA_DIR: string = globalThis?.process?.env?.DATA_DIR || "./data";
/** Cookie 记录文件名。 */
const COOKIES_FILE = "cookies.json";
/** 后台用户文件名。 */
const USERS_FILE = "users.json";
/** 操作日志文件名。 */
const LOGS_FILE = "logs.json";
/** 登录安全状态文件名。 */
const SECURITY_FILE = "security.json";
/** 后台配置文件名。 */
const CONFIG_FILE = "config.json";
/** 监测日志文件名。 */
const MONITOR_LOGS_FILE = "monitor_logs.json";
/** 接口日志文件名。 */
const API_LOGS_FILE = "api_logs.json";
/** API Token 文件名。 */
const API_TOKENS_FILE = "api_tokens.json";
/** Cookie 加密密钥的默认文件名。 */
const COOKIE_KEY_FILE = "cookie-encryption.key";
/** 加密 Cookie 值的存储前缀。 */
const COOKIE_ENCRYPTION_PREFIX = "enc:v1:";
/** 相同接口错误日志的去重时间窗口（毫秒）。 */
const API_LOG_DEDUPE_WINDOW_MS = 10 * 1000;
/** 触发账户锁定的最大连续登录失败次数。 */
const MAX_LOGIN_ATTEMPTS = 5;
/** 账户锁定时长（毫秒）。 */
const LOCKOUT_DURATION = 15 * 60 * 1000;
/** QQ 音乐滑块验证失败后的冷却时长（毫秒）。 */
const TENCENT_SLIDER_COOLDOWN = 60 * 60 * 1000;

/** 管理 Cookie、用户、日志、配置和 API Token 的持久化数据仓库。 */
class DataStore {
  cookies: Map<string, StoredCookie>;
  users: Map<string, UserRecord>;
  logs: OperationLog[];
  loginAttempts: Map<string, number>;
  lockedAccounts: Map<string, LoginLock>;
  config: StoreConfig;
  monitorLogs: MonitorLogRecord[];
  apiLogs: ApiLogRecord[];
  apiTokens: Map<string, ApiTokenRecord>;
  cookieEncryptionKey: Buffer | null;
  initialized: boolean;

  /** 初始化内存中的数据集与默认配置。 */
  constructor() {
    this.cookies = new Map();
    this.users = new Map();
    this.logs = [];
    this.loginAttempts = new Map();
    this.lockedAccounts = new Map();
    this.config = {};
    this.monitorLogs = [];
    this.apiLogs = [];
    this.apiTokens = new Map();
    this.cookieEncryptionKey = null;
    this.initialized = false;
  }

  /** 初始化数据目录，加载持久化数据，并在无用户时创建默认管理员。 */
  async init(): Promise<void> {
    if (this.initialized) return;

    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      this.initCookieEncryptionKey();
      await this.loadFromFile();
    } catch (e) {
      console.log("DataStore init:", errorMessage(e));
    }

    if (this.users.size === 0) {
      const username = String(config.ADMIN_USERNAME || "admin").trim() || "admin";
      const password = String(config.ADMIN_PASSWORD || "admin123");
      this.users.set(username, {
        username,
        password: this.hashPassword(password),
        role: "admin",
        createdAt: Date.now(),
      });
      await this.saveToFile();
    }

    this.initialized = true;
  }

  /** 计算后台账户密码的兼容哈希。 */
  hashPassword(password: string): string {
    return hashPasswordValue(password);
  }

  /** 解析 Cookie 加密密钥配置。 */
  parseCookieEncryptionKey(value: unknown): Buffer | null {
    return parseCookieKey(value);
  }

  /** 读取或自动生成 Cookie 加密密钥。 */
  initCookieEncryptionKey(): void {
    if (this.cookieEncryptionKey) return;
    const configured = globalThis?.process?.env?.METING_COOKIE_ENCRYPTION_KEY;
    if (configured) {
      const key = this.parseCookieEncryptionKey(configured);
      if (!key) throw new Error("METING_COOKIE_ENCRYPTION_KEY 必须是 32 字节 base64 或 64 位 hex");
      this.cookieEncryptionKey = key;
      return;
    }

    const keyPath =
      globalThis?.process?.env?.METING_COOKIE_KEY_FILE || path.join(DATA_DIR, COOKIE_KEY_FILE);
    if (fs.existsSync(keyPath)) {
      const key = this.parseCookieEncryptionKey(fs.readFileSync(keyPath, "utf-8"));
      if (!key) throw new Error(`Cookie 加密密钥文件无效: ${keyPath}`);
      this.cookieEncryptionKey = key;
      return;
    }

    const key = nodeCrypto.randomBytes(32);
    fs.writeFileSync(keyPath, key.toString("base64"), { mode: 0o600, flag: "wx" });
    try {
      fs.chmodSync(keyPath, 0o600);
    } catch {}
    this.cookieEncryptionKey = key;
    console.log(`Cookie encryption: 已自动生成密钥 ${keyPath}`);
  }

  /** 使用 AES-256-GCM 加密 Cookie 值。 */
  encryptCookieValue(value: unknown, id: string, platform: string): string {
    if (!value) return "";
    if (!this.cookieEncryptionKey) throw new Error("Cookie 加密密钥未初始化");
    if (String(value).startsWith(COOKIE_ENCRYPTION_PREFIX)) return String(value);
    const iv = nodeCrypto.randomBytes(12);
    const cipher = nodeCrypto.createCipheriv("aes-256-gcm", this.cookieEncryptionKey, iv);
    cipher.setAAD(Buffer.from(`${id}:${platform}`));
    const encrypted = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${COOKIE_ENCRYPTION_PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
  }

  /** 解密 Cookie 值，并标记是否来自明文旧数据。 */
  decryptCookieValue(
    value: unknown,
    id: string,
    platform: string,
  ): { value: string; legacy: boolean } {
    const raw = String(value || "");
    if (!raw.startsWith(COOKIE_ENCRYPTION_PREFIX)) return { value: raw, legacy: Boolean(raw) };
    if (!this.cookieEncryptionKey) throw new Error("Cookie 加密密钥未初始化");
    const parts = raw.slice(COOKIE_ENCRYPTION_PREFIX.length).split(":");
    if (parts.length !== 3) throw new Error(`Cookie 密文格式无效: ${id}`);
    try {
      const decipher = nodeCrypto.createDecipheriv(
        "aes-256-gcm",
        this.cookieEncryptionKey,
        Buffer.from(parts[0], "base64"),
      );
      decipher.setAAD(Buffer.from(`${id}:${platform}`));
      decipher.setAuthTag(Buffer.from(parts[1], "base64"));
      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(parts[2], "base64")),
        decipher.final(),
      ]);
      return { value: decrypted.toString("utf8"), legacy: false };
    } catch {
      throw new Error(`Cookie 无法解密，请检查加密密钥是否被更换（记录 ${id}）`);
    }
  }

  /** 将全部 Cookie 加密后原子写入磁盘。 */
  saveCookiesFile(): void {
    const encrypted: Record<string, StoredCookie> = {};
    for (const [id, cookie] of this.cookies) {
      encrypted[id] = {
        ...cookie,
        cookie: this.encryptCookieValue(cookie.cookie, id, cookie.platform),
      };
    }
    const cookiesPath = path.join(DATA_DIR, COOKIES_FILE);
    const temporaryPath = `${cookiesPath}.tmp`;
    fs.writeFileSync(temporaryPath, JSON.stringify(encrypted, null, 2), { mode: 0o600 });
    fs.renameSync(temporaryPath, cookiesPath);
    try {
      fs.chmodSync(cookiesPath, 0o600);
    } catch {}
  }

  /** 从数据目录加载所有持久化文件并迁移旧 Cookie 数据。 */
  async loadFromFile(): Promise<void> {
    try {
      const cookiesPath = path.join(DATA_DIR, COOKIES_FILE);
      if (fs.existsSync(cookiesPath)) {
        const data = JSON.parse(fs.readFileSync(cookiesPath, "utf-8")) as Record<
          string,
          StoredCookie
        >;
        this.cookies = new Map(Object.entries(data));
        let migrated = false;
        for (const [id, cookie] of this.cookies) {
          const decrypted = this.decryptCookieValue(cookie?.cookie, id, cookie?.platform);
          if (decrypted.legacy) migrated = true;
          cookie.cookie = decrypted.value;
          const legacyNote = String(cookie?.note || "");
          if (!legacyNote.startsWith("contribution:")) continue;
          const contributionKey = legacyNote.slice("contribution:".length);
          const providerName = String(cookie.providerName || cookie.createdBy || "匿名用户")
            .trim()
            .slice(0, 40);
          this.cookies.set(id, {
            ...cookie,
            note: `首页共享 · ${providerName}`,
            source: "contribution",
            contributionKey,
            providerName,
          });
          migrated = true;
        }
        if (migrated) {
          this.saveCookiesFile();
        }
      }

      const usersPath = path.join(DATA_DIR, USERS_FILE);
      if (fs.existsSync(usersPath)) {
        const data = JSON.parse(fs.readFileSync(usersPath, "utf-8")) as Record<string, UserRecord>;
        this.users = new Map(Object.entries(data));
      }

      const logsPath = path.join(DATA_DIR, LOGS_FILE);
      if (fs.existsSync(logsPath)) {
        this.logs = JSON.parse(fs.readFileSync(logsPath, "utf-8")) as OperationLog[];
      }

      const securityPath = path.join(DATA_DIR, SECURITY_FILE);
      if (fs.existsSync(securityPath)) {
        const data = JSON.parse(fs.readFileSync(securityPath, "utf-8")) as SecurityFileData;
        this.loginAttempts = new Map(Object.entries(data.loginAttempts || {}));
        this.lockedAccounts = new Map(Object.entries(data.lockedAccounts || {}));
      }

      const configPath = path.join(DATA_DIR, CONFIG_FILE);
      if (fs.existsSync(configPath)) {
        this.config = JSON.parse(fs.readFileSync(configPath, "utf-8")) as StoreConfig;
      }

      const monitorLogsPath = path.join(DATA_DIR, MONITOR_LOGS_FILE);
      if (fs.existsSync(monitorLogsPath)) {
        this.monitorLogs = JSON.parse(
          fs.readFileSync(monitorLogsPath, "utf-8"),
        ) as MonitorLogRecord[];
      }

      const apiLogsPath = path.join(DATA_DIR, API_LOGS_FILE);
      if (fs.existsSync(apiLogsPath)) {
        this.apiLogs = JSON.parse(fs.readFileSync(apiLogsPath, "utf-8")) as ApiLogRecord[];
      }

      const apiTokensPath = path.join(DATA_DIR, API_TOKENS_FILE);
      if (fs.existsSync(apiTokensPath)) {
        const data = JSON.parse(fs.readFileSync(apiTokensPath, "utf-8")) as Record<
          string,
          ApiTokenRecord
        >;
        this.apiTokens = new Map(Object.entries(data));
      }
    } catch (e) {
      console.error("Load data error:", errorMessage(e));
    }
  }

  /** 将当前内存数据写回数据目录。 */
  async saveToFile(): Promise<void> {
    try {
      this.saveCookiesFile();

      const usersPath = path.join(DATA_DIR, USERS_FILE);
      fs.writeFileSync(usersPath, JSON.stringify(Object.fromEntries(this.users), null, 2));

      const logsPath = path.join(DATA_DIR, LOGS_FILE);
      const recentLogs = this.logs.slice(-1000);
      fs.writeFileSync(logsPath, JSON.stringify(recentLogs, null, 2));

      const securityPath = path.join(DATA_DIR, SECURITY_FILE);
      const securityData = {
        loginAttempts: Object.fromEntries(this.loginAttempts),
        lockedAccounts: Object.fromEntries(this.lockedAccounts),
      };
      fs.writeFileSync(securityPath, JSON.stringify(securityData, null, 2));

      const configPath = path.join(DATA_DIR, CONFIG_FILE);
      fs.writeFileSync(configPath, JSON.stringify(this.config, null, 2));

      const monitorLogsPath = path.join(DATA_DIR, MONITOR_LOGS_FILE);
      const recentMonitorLogs = this.monitorLogs.slice(-500);
      fs.writeFileSync(monitorLogsPath, JSON.stringify(recentMonitorLogs, null, 2));

      const apiLogsPath = path.join(DATA_DIR, API_LOGS_FILE);
      const recentApiLogs = this.apiLogs.slice(-1000);
      fs.writeFileSync(apiLogsPath, JSON.stringify(recentApiLogs, null, 2));

      const apiTokensPath = path.join(DATA_DIR, API_TOKENS_FILE);
      fs.writeFileSync(apiTokensPath, JSON.stringify(Object.fromEntries(this.apiTokens), null, 2));
    } catch (e) {
      console.error("Save data error:", errorMessage(e));
    }
  }

  /** 生成数据记录 ID。 */
  generateId(): string {
    return createId();
  }

  /** 追加操作日志，并按需触发持久化。 */
  async addLog(action: string, details: string, username = "system"): Promise<OperationLog> {
    const log: OperationLog = {
      id: this.generateId(),
      action,
      details,
      username,
      timestamp: Date.now(),
      ip: "",
    };
    this.logs.push(log);

    if (this.logs.length % 10 === 0) {
      await this.saveToFile();
    }

    return log;
  }

  /** 按倒序分页获取操作日志。 */
  getLogs(limit = 100, offset = 0): OperationLog[] {
    return this.logs
      .slice()
      .reverse()
      .slice(offset, offset + limit);
  }

  /** 校验 Cookie 格式是否满足对应平台的登录要求。 */
  validateCookieFormat(
    platform: string | null | undefined,
    cookieData: unknown,
  ): CookieFormatValidationResult {
    return validateCookieFormatValue(platform, cookieData);
  }

  /** 新增 Cookie，支持在线验证与共享池覆盖更新。 */
  async addCookie(
    platform: string,
    cookieData: string,
    note = "",
    username = "system",
    skipValidation = false,
    metadata: CookieMetadata = {},
  ): Promise<StoreResult<StoredCookie>> {
    const formatValidation = this.validateCookieFormat(platform, cookieData);
    if (!formatValidation.valid) {
      return { success: false, error: formatValidation.error };
    }

    const contributionKey = String(metadata?.contributionKey || "").trim();
    const legacyNote = String(metadata?.legacyNote || "").trim();
    if (note || contributionKey) {
      for (const [existingId, existingCookie] of this.cookies) {
        const sameContribution =
          contributionKey &&
          existingCookie.platform === platform &&
          (existingCookie.contributionKey === contributionKey ||
            existingCookie.note === legacyNote);
        if (
          existingCookie.platform === platform &&
          (existingCookie.note === note || sameContribution)
        ) {
          const updateResult = await this.updateCookie(
            existingId,
            {
              cookie: cookieData,
              note,
              source: metadata.source || existingCookie.source,
              contributionKey: contributionKey || existingCookie.contributionKey,
              providerName: metadata.providerName || existingCookie.providerName,
              contributionToken: String(
                metadata.contributionToken || existingCookie.contributionToken || "",
              ).trim(),
            },
            username,
            skipValidation,
          );
          if (updateResult.success) {
            await this.addLog("cookie_update", `覆盖${platform} Cookie: ${note}`, username);
          }
          return updateResult;
        }
      }
    }

    const id = this.generateId();
    const cookie: StoredCookie = {
      id,
      platform: platform as AppPlatform,
      cookie: cookieData,
      note,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      createdBy: username,
      isActive: true,
      isValid: null,
      validatedAt: null,
      userInfo: null,
      validationError: null,
      source: metadata.source || "admin",
      contributionKey: contributionKey || "",
      providerName: String(metadata.providerName || "")
        .trim()
        .slice(0, 40),
      contributionToken: String(metadata.contributionToken || "").trim(),
    };

    if (!skipValidation) {
      const onlineValidation = await validateCookieOnline(platform, cookieData);
      cookie.isValid = onlineValidation.valid;
      cookie.validatedAt = Date.now();
      cookie.userInfo = onlineValidation.userInfo;
      cookie.validationError = onlineValidation.error;

      if (!onlineValidation.valid) {
        return {
          success: false,
          error: `Cookie验证失败: ${onlineValidation.error}`,
          validationError: onlineValidation.error,
        };
      }
    }

    this.cookies.set(id, cookie);
    await this.addLog("cookie_add", `添加${platform} Cookie: ${note || id}`, username);
    await this.saveToFile();

    return { success: true, data: cookie };
  }

  /** 在线验证指定 Cookie 并更新验证结果。 */
  async verifyCookie(id: string, username = "system"): Promise<StoreResult<CookieValidationData>> {
    const cookie = this.cookies.get(id);
    if (!cookie) {
      return { success: false, error: "Cookie不存在" };
    }

    const validation = await validateCookieOnline(cookie.platform, cookie.cookie);

    cookie.isValid = validation.valid;
    cookie.validatedAt = Date.now();
    cookie.userInfo = validation.userInfo;
    cookie.validationError = validation.error;
    cookie.updatedAt = Date.now();

    this.cookies.set(id, cookie);
    await this.addLog(
      "cookie_verify",
      `验证${cookie.platform} Cookie: ${cookie.note || id} - ${validation.valid ? "有效" : "无效"}`,
      username,
    );
    await this.saveToFile();

    return {
      success: true,
      data: {
        id: cookie.id,
        isValid: cookie.isValid,
        validatedAt: cookie.validatedAt,
        userInfo: cookie.userInfo,
        validationError: cookie.validationError,
      },
    };
  }

  /** 更新 Cookie 内容或元数据，支持重新在线验证。 */
  async updateCookie(
    id: string,
    updates: CookieUpdateInput,
    username = "system",
    skipValidation = false,
  ): Promise<StoreResult<StoredCookie>> {
    const cookie = this.cookies.get(id);
    if (!cookie) {
      return { success: false, error: "Cookie不存在" };
    }

    if (updates.cookie) {
      const formatValidation = this.validateCookieFormat(cookie.platform, updates.cookie);
      if (!formatValidation.valid) {
        return { success: false, error: formatValidation.error };
      }

      if (!skipValidation && updates.cookie !== cookie.cookie) {
        const onlineValidation = await validateCookieOnline(cookie.platform, updates.cookie);
        updates.isValid = onlineValidation.valid;
        updates.validatedAt = Date.now();
        updates.userInfo = onlineValidation.userInfo;
        updates.validationError = onlineValidation.error;

        if (!onlineValidation.valid) {
          return {
            success: false,
            error: `Cookie验证失败: ${onlineValidation.error}`,
            validationError: onlineValidation.error,
          };
        }
      }
    }

    const updatedCookie: StoredCookie = {
      ...cookie,
      ...updates,
      ...(updates.cookie && updates.cookie !== cookie.cookie
        ? {
            urlErrorCount: 0,
            lastFailedSongmid: "",
            tencentVerificationSongmid: "",
            tencentCooldownUntil: 0,
          }
        : {}),
      updatedAt: Date.now(),
    };

    this.cookies.set(id, updatedCookie);
    await this.addLog(
      "cookie_update",
      `更新${cookie.platform} Cookie: ${cookie.note || id}`,
      username,
    );
    await this.saveToFile();

    return { success: true, data: updatedCookie };
  }

  /** 删除指定 Cookie 并记录操作日志。 */
  async deleteCookie(id: string, username = "system"): Promise<StoreResult> {
    const cookie = this.cookies.get(id);
    if (!cookie) {
      return { success: false, error: "Cookie不存在" };
    }

    this.cookies.delete(id);
    await this.addLog(
      "cookie_delete",
      `删除${cookie.platform} Cookie: ${cookie.note || id}`,
      username,
    );
    await this.saveToFile();

    return { success: true };
  }

  /** 按 ID 获取 Cookie 原始记录。 */
  getCookie(id: string): StoredCookie | undefined {
    return this.cookies.get(id);
  }

  /** 获取 Cookie 列表，按会员状态、平台和创建时间排序。 */
  getCookies(platform: string | null = null): StoredCookie[] {
    let cookies = Array.from(this.cookies.values());
    if (platform) {
      cookies = cookies.filter(c => c.platform === platform);
    }
    return cookies.sort((a, b) => {
      const membershipRank = Number(cookieHasMembership(a)) - Number(cookieHasMembership(b));
      if (membershipRank) return membershipRank;
      const platformRank = getCookiePlatformRank(a.platform) - getCookiePlatformRank(b.platform);
      if (platformRank) return platformRank;
      return Number(b.createdAt || 0) - Number(a.createdAt || 0);
    });
  }

  /** 获取指定平台当前可用的普通账号。 */
  getActiveCookie(platform: string): StoredCookie | null {
    const cookies = this.getCookies(platform).filter(c => c.isActive && isCookieAvailable(c));
    return selectActiveCookie(cookies);
  }

  /** 获取指定平台配置的 FM 优先账号 ID。 */
  getFmPriorityCookieId(platform: string): string | null {
    return this.config.fmPriorityCookieIds?.[platform] || null;
  }

  /** 获取指定平台当前可用的 FM 账号。 */
  getActiveCookieForFm(platform: string): StoredCookie | null {
    const cookies = this.getCookies(platform).filter(c => c.isActive && isFmCookieAvailable(c));
    const priorityId = this.getFmPriorityCookieId(platform);
    if (priorityId) {
      const priorityCookie = cookies.find(cookie => cookie.id === priorityId);
      if (priorityCookie) return priorityCookie;
    }
    return selectFmCookie(cookies);
  }

  /** 在排除指定账号后选择可用的 FM 兜底账号。 */
  getFallbackCookieForFm(
    platform: string,
    excludedId: string | string[] = [],
  ): StoredCookie | null {
    const excludedIds = new Set(Array.isArray(excludedId) ? excludedId : [excludedId]);
    const excludedCookies = new Set(
      [...excludedIds].map(id => this.getCookie(id)?.cookie).filter(Boolean),
    );
    const candidates = this.getCookies(platform).filter(
      cookie =>
        !excludedIds.has(cookie.id) &&
        !excludedCookies.has(cookie.cookie) &&
        cookie.isActive &&
        isFmCookieAvailable(cookie) &&
        cookie.userInfo &&
        cookieCanPlayRequirement(cookie, "VIP"),
    );
    if (!candidates.length) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  /** 记录 FM 取流失败，并短暂冷却该账号。 */
  async recordCookieFmFailure(id: string): Promise<void> {
    const cookie = this.cookies.get(id);
    if (!cookie) return;
    cookie.fmErrorCount = (Number(cookie.fmErrorCount) || 0) + 1;
    cookie.fmCooldownUntil = Date.now() + 30 * 1000;
  }

  /** 记录 FM 取流成功，并重置失败状态。 */
  async recordCookieFmSuccess(id: string): Promise<void> {
    const cookie = this.cookies.get(id);
    if (!cookie) return;
    cookie.fmErrorCount = 0;
    cookie.fmCooldownUntil = 0;
    cookie.fmSuccessCount = (Number(cookie.fmSuccessCount) || 0) + 1;
    await this.saveToFile();
  }

  /** 记录普通请求成功次数。 */
  async recordCookieRequestSuccess(id: string): Promise<void> {
    const cookie = this.cookies.get(id);
    if (!cookie) return;
    cookie.requestSuccessCount = (Number(cookie.requestSuccessCount) || 0) + 1;
    await this.saveToFile();
  }

  /** 设置或清空指定平台的 FM 优先账号。 */
  async setFmPriorityCookie(
    platform: string,
    cookieId: string | null | undefined,
    operator = "system",
  ): Promise<StoreResult<PublicStoreConfig>> {
    if (!["netease", "tencent", "qishui", "kugou"].includes(platform)) {
      return { success: false, error: "无效的平台类型" };
    }
    const id = String(cookieId || "").trim();
    if (id) {
      const cookie = this.cookies.get(id);
      if (!cookie || cookie.platform !== platform) {
        return { success: false, error: "指定的 Cookie 不存在或平台不匹配" };
      }
    }
    this.config.fmPriorityCookieIds = { ...(this.config.fmPriorityCookieIds || {}) };
    if (id) this.config.fmPriorityCookieIds[platform] = id;
    else delete this.config.fmPriorityCookieIds[platform];
    await this.addLog("config_update", `更新${platform} FM 优先账号: ${id || "已清空"}`, operator);
    await this.saveToFile();
    return { success: true, data: this.getConfig() };
  }

  /**
   * 根据音质要求智能选择 cookie
   * @param {string} platform - 平台名称
   * @param {string} quality - 音质等级
   * @returns {object|null} - 选中的 cookie 或 null
   */
  getActiveCookieForQuality(
    platform: string,
    quality = "standard",
    preferFm = false,
  ): StoredCookie | null {
    const cookies = this.getCookies(platform).filter(c => c.isActive && isCookieAvailable(c));
    if (cookies.length === 0) return null;
    const candidates = preferFm
      ? cookies.map(cookie => ({
          ...cookie,
          fmPriority: cookie.id === this.getFmPriorityCookieId(platform),
        }))
      : cookies;
    return selectCookieForQuality(candidates, quality, platform, preferFm);
  }

  /** 在排除指定账号后按目标音质选择兜底账号。 */
  getFallbackCookieForQuality(
    platform: string,
    quality: string | undefined,
    excludedId: string | string[] | undefined,
  ): StoredCookie | null {
    const excludedIds = new Set(
      (Array.isArray(excludedId) ? excludedId : [excludedId]).filter(
        (id): id is string => typeof id === "string",
      ),
    );
    const excludedCookies = new Set(
      [...excludedIds].map(id => this.getCookie(id)?.cookie).filter(Boolean),
    );
    const requirement = getQualityRequirement(quality, platform);
    const cookies = this.getCookies(platform).filter(
      cookie =>
        !excludedIds.has(cookie.id) &&
        !excludedCookies.has(cookie.cookie) &&
        cookie.isActive &&
        isCookieAvailable(cookie) &&
        cookie.userInfo &&
        cookieCanPlayRequirement(cookie, "VIP") &&
        (platform === "tencent" ||
          (cookie.userInfo && cookieCanPlayRequirement(cookie, requirement))),
    );
    if (platform === "tencent") return selectCookieForQuality(cookies, quality, platform);
    return selectRandomCookie(cookies);
  }

  /** 记录播放地址获取失败，并维护 QQ 音乐滑块冷却状态。 */
  async recordCookieUrlFailure(
    id: string,
    songmid = "",
    verificationRequired = false,
  ): Promise<void> {
    const cookie = this.cookies.get(id);
    if (!cookie) return;
    cookie.urlErrorCount = (cookie.urlErrorCount || 0) + 1;
    if (cookie.platform === "tencent") {
      if (songmid) cookie.lastFailedSongmid = songmid;
      // 冷却窗口结束后仍然只是普通的取流失败，说明后续请求已不再要求滑块验证，
      // 残留的待处理标记必须清掉，否则管理端顶部会一直挂着一个打不开的账号。
      if (
        !verificationRequired &&
        cookie.tencentVerificationSongmid &&
        Number(cookie.tencentCooldownUntil) <= Date.now()
      ) {
        cookie.tencentVerificationSongmid = "";
        cookie.tencentCooldownUntil = 0;
      }
      if (verificationRequired) {
        cookie.tencentSliderCount = (Number(cookie.tencentSliderCount) || 0) + 1;
        cookie.tencentVerificationSongmid = songmid;
        cookie.tencentCooldownUntil = Date.now() + TENCENT_SLIDER_COOLDOWN;
      }
    }
    await this.saveToFile();
  }

  /** 清零 QQ 音乐播放地址失败状态与滑块冷却。 */
  async recordCookieUrlSuccess(id: string): Promise<void> {
    const cookie = this.cookies.get(id);
    if (
      !cookie ||
      cookie.platform !== "tencent" ||
      (!cookie.urlErrorCount &&
        !cookie.lastFailedSongmid &&
        !cookie.tencentVerificationSongmid &&
        !cookie.tencentCooldownUntil)
    )
      return;
    cookie.urlErrorCount = 0;
    cookie.lastFailedSongmid = "";
    cookie.tencentVerificationSongmid = "";
    cookie.tencentCooldownUntil = 0;
    await this.saveToFile();
  }

  /**
   * 清除 QQ 音乐滑块的待处理状态。
   *
   * 滑块标记只有两个有效来源：内存里的官方挑战（5 分钟）和持久化的冷却窗口（1 小时）。
   * 两者都失效、或探测确认 QQ 已不再要求验证时，标记就是残留；保留它会让管理端顶部
   * 一直显示一个点开却「没有滑块」的账号。
   */
  async clearTencentSliderState(id: string): Promise<void> {
    const cookie = this.cookies.get(id);
    if (!cookie || cookie.platform !== "tencent") return;
    if (!cookie.tencentVerificationSongmid && !cookie.tencentCooldownUntil) return;
    cookie.tencentVerificationSongmid = "";
    cookie.tencentCooldownUntil = 0;
    await this.saveToFile();
  }

  /**
   * 判断指定音质是否需要 SVIP
   * @param {string} quality - 音质等级
   * @param {string} platform - 平台名称
   * @returns {boolean}
   */
  isQualityRequiresSvip(quality: string | undefined, platform: string): boolean {
    return checkQualityRequiresSvip(quality, platform);
  }

  /** 判断账户是否处于登录锁定期。 */
  isAccountLocked(username: string): boolean {
    const lockInfo = this.lockedAccounts.get(username);
    if (!lockInfo) return false;

    if (Date.now() > lockInfo.lockedUntil) {
      this.lockedAccounts.delete(username);
      this.loginAttempts.delete(username);
      return false;
    }
    return true;
  }

  /** 获取账户锁定剩余分钟数。 */
  getLockRemainingTime(username: string): number {
    const lockInfo = this.lockedAccounts.get(username);
    if (!lockInfo) return 0;
    return Math.ceil((lockInfo.lockedUntil - Date.now()) / 1000 / 60);
  }

  /** 记录一次登录失败，达到阈值后锁定账户。 */
  recordFailedLogin(username: string): void {
    const attempts = (this.loginAttempts.get(username) || 0) + 1;
    this.loginAttempts.set(username, attempts);

    if (attempts >= MAX_LOGIN_ATTEMPTS) {
      this.lockedAccounts.set(username, {
        lockedAt: Date.now(),
        lockedUntil: Date.now() + LOCKOUT_DURATION,
        attempts,
      });
    }
  }

  /** 清除账户的登录失败次数与锁定状态。 */
  clearFailedLogins(username: string): void {
    this.loginAttempts.delete(username);
    if (this.lockedAccounts.has(username)) {
      this.lockedAccounts.delete(username);
    }
  }

  /** 校验账号密码并签发登录 Token，必要时要求 2FA。 */
  async authenticateUser(username: string, password: string): Promise<AuthenticationResult> {
    if (this.isAccountLocked(username)) {
      const remaining = this.getLockRemainingTime(username);
      return {
        success: false,
        error: `账户已被锁定，请在 ${remaining} 分钟后重试`,
        locked: true,
        remainingMinutes: remaining,
      };
    }

    const user = this.users.get(username);
    if (!user) {
      this.recordFailedLogin(username);
      return { success: false, error: "用户不存在" };
    }

    if (user.password !== this.hashPassword(password)) {
      this.recordFailedLogin(username);
      const attempts = this.loginAttempts.get(username) || 0;
      const remaining = MAX_LOGIN_ATTEMPTS - attempts;
      if (remaining > 0) {
        return { success: false, error: `密码错误，还剩 ${remaining} 次尝试机会` };
      } else {
        return {
          success: false,
          error: "登录失败次数过多，账户已被锁定 15 分钟",
          locked: true,
        };
      }
    }

    this.clearFailedLogins(username);

    if (user.twoFactorEnabled) {
      return {
        success: true,
        require2FA: true,
        data: {
          username: user.username,
          role: user.role,
        },
      };
    }

    const token = this.generateId();
    user.token = token;
    user.lastLogin = Date.now();
    this.users.set(username, user);

    await this.addLog("user_login", `用户登录: ${username}`, username);
    await this.saveToFile();

    return {
      success: true,
      data: {
        username: user.username,
        role: user.role,
        token,
      },
    };
  }

  /** 校验 2FA 验证码并完成登录。 */
  async verify2FALogin(username: string, code: string): Promise<AuthenticationResult> {
    const user = this.users.get(username);
    if (!user || !user.twoFactorEnabled) {
      return { success: false, error: "2FA未启用" };
    }

    if (!this.verify2FACode(username, code)) {
      this.recordFailedLogin(username);
      return { success: false, error: "验证码错误" };
    }

    this.clearFailedLogins(username);

    const token = this.generateId();
    user.token = token;
    user.lastLogin = Date.now();
    this.users.set(username, user);

    await this.addLog("user_login", `用户登录(2FA): ${username}`, username);
    await this.saveToFile();

    return {
      success: true,
      data: {
        username: user.username,
        role: user.role,
        token,
      },
    };
  }

  /** 生成 2FA 临时密钥与 otpauth 绑定地址。 */
  setup2FA(username: string): StoreResult<Setup2FAData> {
    const user = this.users.get(username);
    if (!user) {
      return { success: false, error: "用户不存在" };
    }

    const secret = generateSecret();

    user.twoFactorTempSecret = secret;
    this.users.set(username, user);

    const issuer = "Meting-API";
    const accountName = username;
    const otpAuthUrl = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(accountName)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;

    return {
      success: true,
      data: {
        secret,
        otpAuthUrl,
      },
    };
  }

  /** 校验验证码并正式启用 2FA。 */
  async enable2FA(username: string, code: string): Promise<StoreResult> {
    const user = this.users.get(username);
    if (!user) {
      return { success: false, error: "用户不存在" };
    }

    if (!user.twoFactorTempSecret) {
      return { success: false, error: "请先获取2FA设置信息" };
    }

    const currentCode = generateTOTP(user.twoFactorTempSecret);
    if (code !== currentCode) {
      const prevCounter = Math.floor(Date.now() / 1000 / 30) - 1;
      const prevCode = generateTOTPForCounter(user.twoFactorTempSecret, prevCounter);
      if (code !== prevCode) {
        return { success: false, error: "验证码错误，请重新输入" };
      }
    }

    user.twoFactorSecret = user.twoFactorTempSecret;
    user.twoFactorEnabled = true;
    delete user.twoFactorTempSecret;
    this.users.set(username, user);

    await this.addLog("2fa_enable", `启用双因素认证: ${username}`, username);
    await this.saveToFile();

    return { success: true };
  }

  /** 校验密码并关闭 2FA。 */
  async disable2FA(username: string, password: string): Promise<StoreResult> {
    const user = this.users.get(username);
    if (!user) {
      return { success: false, error: "用户不存在" };
    }

    if (user.password !== this.hashPassword(password)) {
      return { success: false, error: "密码错误" };
    }

    user.twoFactorEnabled = false;
    delete user.twoFactorSecret;
    delete user.twoFactorTempSecret;
    this.users.set(username, user);

    await this.addLog("2fa_disable", `禁用双因素认证: ${username}`, username);
    await this.saveToFile();

    return { success: true };
  }

  /** 校验当前或上一个时间窗口的 TOTP 验证码。 */
  verify2FACode(username: string, code: string): boolean {
    const user = this.users.get(username);
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      return false;
    }

    const currentCode = generateTOTP(user.twoFactorSecret);
    if (code === currentCode) return true;

    const prevCounter = Math.floor(Date.now() / 1000 / 30) - 1;
    const prevCode = generateTOTPForCounter(user.twoFactorSecret, prevCounter);
    if (code === prevCode) return true;

    return false;
  }

  /** 获取指定用户的 2FA 启用状态。 */
  get2FAStatus(username: string): TwoFactorStatus {
    const user = this.users.get(username);
    if (!user) {
      return { enabled: false };
    }
    return { enabled: user.twoFactorEnabled || false };
  }

  /** 吊销用户登录 Token 并记录退出日志。 */
  async logoutUser(username: string): Promise<{ success: boolean }> {
    const user = this.users.get(username);
    if (user) {
      delete user.token;
      this.users.set(username, user);
      await this.addLog("user_logout", `用户登出: ${username}`, username);
      await this.saveToFile();
    }
    return { success: true };
  }

  /** 校验用户会话 Token 是否有效。 */
  validateToken(username: string, token: string): boolean | undefined {
    const user = this.users.get(username);
    return user && user.token === token;
  }

  /** 新建后台用户并记录操作日志。 */
  async addUser(
    userData: AddUserInput,
    operator = "system",
  ): Promise<StoreResult<{ username: string; role: UserRole }>> {
    if (this.users.has(userData.username)) {
      return { success: false, error: "用户名已存在" };
    }

    const user: UserRecord = {
      username: userData.username,
      password: this.hashPassword(userData.password),
      role: userData.role || "user",
      createdAt: Date.now(),
      createdBy: operator,
    };

    this.users.set(userData.username, user);
    await this.addLog("user_add", `添加用户: ${userData.username}`, operator);
    await this.saveToFile();

    return { success: true, data: { username: user.username, role: user.role } };
  }

  /** 更新用户的用户名、密码或角色。 */
  async updateUser(
    username: string,
    updates: UpdateUserInput,
    operator = "system",
  ): Promise<StoreResult<{ username: string; role: UserRole; renamed?: boolean }>> {
    const user = this.users.get(username);
    if (!user) {
      return { success: false, error: "用户不存在" };
    }

    if (updates.newUsername && updates.newUsername !== username) {
      if (this.users.has(updates.newUsername)) {
        return { success: false, error: "新用户名已存在" };
      }

      const newUser = { ...user, username: updates.newUsername };
      this.users.delete(username);
      this.users.set(updates.newUsername, newUser);

      if (updates.password) {
        newUser.password = this.hashPassword(updates.password);
      }
      if (updates.role) {
        newUser.role = updates.role;
      }

      await this.addLog("user_update", `更新用户: ${username} -> ${updates.newUsername}`, operator);
      await this.saveToFile();

      return {
        success: true,
        data: { username: updates.newUsername, role: newUser.role, renamed: true },
      };
    }

    if (updates.password) {
      user.password = this.hashPassword(updates.password);
    }
    if (updates.role) {
      user.role = updates.role;
    }

    this.users.set(username, user);
    await this.addLog("user_update", `更新用户: ${username}`, operator);
    await this.saveToFile();

    return { success: true, data: { username: user.username, role: user.role } };
  }

  /** 删除指定后台用户，默认管理员除外。 */
  async deleteUser(username: string, operator = "system"): Promise<StoreResult> {
    if (username === "admin") {
      return { success: false, error: "不能删除管理员账户" };
    }

    if (!this.users.has(username)) {
      return { success: false, error: "用户不存在" };
    }

    this.users.delete(username);
    await this.addLog("user_delete", `删除用户: ${username}`, operator);
    await this.saveToFile();

    return { success: true };
  }

  /** 获取不含密码与 Token 的用户摘要列表。 */
  getUsers(): PublicUser[] {
    return Array.from(this.users.values()).map(u => ({
      username: u.username,
      role: u.role,
      createdAt: u.createdAt,
      lastLogin: u.lastLogin,
    }));
  }

  /** 获取自定义后台路径。 */
  getAdminPath(): string | null {
    return this.config.adminPath || null;
  }

  /** 设置并校验后台访问路径。 */
  async setAdminPath(
    newPath: string | null | undefined,
    operator = "system",
  ): Promise<StoreResult<{ adminPath: string }>> {
    if (!newPath || typeof newPath !== "string") {
      return { success: false, error: "路径不能为空" };
    }

    const sanitizedPath = newPath.replace(/^\/+|\/+$/g, "").replace(/[^a-zA-Z0-9_-]/g, "");

    if (sanitizedPath.length < 3) {
      return { success: false, error: "路径长度至少为3个字符" };
    }

    if (sanitizedPath === "api" || sanitizedPath === "test") {
      return { success: false, error: "不能使用保留路径" };
    }

    this.config.adminPath = sanitizedPath;
    await this.addLog("config_update", `修改管理后台路径: ${sanitizedPath}`, operator);
    await this.saveToFile();

    return { success: true, data: { adminPath: sanitizedPath } };
  }

  /** 获取可在后台展示的配置摘要。 */
  getConfig(): PublicStoreConfig {
    return {
      adminPath: this.config.adminPath || null,
      webhookUrl: this.config.webhookUrl || null,
      monitorEnabled: this.config.monitorEnabled || false,
      monitorInterval: this.config.monitorInterval || 60,
      qishuiSignerUrl: this.config.qishuiSignerUrl || null,
      fmPriorityCookieIds: { ...(this.config.fmPriorityCookieIds || {}) },
    };
  }

  /** 获取汽水音乐远程签名服务地址。 */
  getQishuiSignerUrl(): string {
    return this.config.qishuiSignerUrl || "";
  }

  /** 设置或清空汽水音乐远程签名服务地址。 */
  async setQishuiSignerUrl(
    url: unknown,
    operator = "system",
  ): Promise<StoreResult<{ qishuiSignerUrl: string | null }>> {
    const value = String(url || "")
      .trim()
      .replace(/\/+$/, "");
    if (value && !/^https?:\/\//i.test(value))
      return { success: false, error: "签名接口地址必须是 http 或 https URL" };
    this.config.qishuiSignerUrl = value || null;
    await this.addLog("config_update", `更新汽水签名接口地址: ${value || "已清空"}`, operator);
    await this.saveToFile();
    return { success: true, data: { qishuiSignerUrl: value || null } };
  }
  /** 获取 Webhook 通知配置。 */
  getWebhookConfig(): WebhookConfig {
    return {
      url: this.config.webhookUrl || null,
      enabled: this.config.webhookEnabled || false,
      contentType: this.config.webhookContentType || "application/json",
      headers: this.config.webhookHeaders || {},
      bodyTemplate: this.config.webhookBodyTemplate || null,
    };
  }

  /** 更新 Webhook 地址、开关、Headers 与 Body 模板。 */
  async setWebhookConfig(
    config: WebhookConfigInput,
    operator = "system",
  ): Promise<StoreResult<WebhookConfig>> {
    if (config.url !== undefined) {
      if (config.url && !this.isValidWebhookUrl(config.url)) {
        return { success: false, error: "无效的Webhook URL格式" };
      }
      this.config.webhookUrl = config.url || null;
    }
    if (config.enabled !== undefined) {
      this.config.webhookEnabled = config.enabled;
    }
    if (config.contentType !== undefined) {
      this.config.webhookContentType = config.contentType || "application/json";
    }
    if (config.headers !== undefined) {
      if (typeof config.headers === "string") {
        try {
          this.config.webhookHeaders = JSON.parse(config.headers);
        } catch {
          return { success: false, error: "Headers JSON格式无效" };
        }
      } else {
        this.config.webhookHeaders = config.headers;
      }
    }
    if (config.bodyTemplate !== undefined) {
      if (typeof config.bodyTemplate === "string") {
        try {
          JSON.parse(config.bodyTemplate);
          this.config.webhookBodyTemplate = config.bodyTemplate;
        } catch {
          return { success: false, error: "Body模板JSON格式无效" };
        }
      } else {
        this.config.webhookBodyTemplate = config.bodyTemplate
          ? JSON.stringify(config.bodyTemplate)
          : null;
      }
    }

    await this.addLog("webhook_update", `更新Webhook配置`, operator);
    await this.saveToFile();

    return { success: true, data: this.getWebhookConfig() };
  }

  /** 校验 Webhook URL 是否为合法的 HTTP(S) 地址。 */
  isValidWebhookUrl(url: string): boolean {
    return checkWebhookUrl(url);
  }

  /** 获取 Cookie 定时监测配置。 */
  getMonitorConfig(): MonitorConfig {
    return {
      enabled: this.config.monitorEnabled || false,
      interval: this.config.monitorInterval || 60,
    };
  }

  /** 更新定时监测开关与检查间隔。 */
  async setMonitorConfig(
    config: MonitorConfigInput,
    operator = "system",
  ): Promise<StoreResult<MonitorConfig>> {
    if (config.enabled !== undefined) {
      this.config.monitorEnabled = config.enabled;
    }
    if (config.interval !== undefined) {
      const interval = parseInt(String(config.interval));
      if (isNaN(interval) || interval < 5) {
        return { success: false, error: "监测间隔不能小于5分钟" };
      }
      if (interval > 1440) {
        return { success: false, error: "监测间隔不能超过1440分钟(24小时)" };
      }
      this.config.monitorInterval = interval;
    }

    await this.addLog(
      "monitor_update",
      `更新监测配置: 启用=${this.config.monitorEnabled}, 间隔=${this.config.monitorInterval}分钟`,
      operator,
    );
    await this.saveToFile();

    return { success: true, data: this.getMonitorConfig() };
  }

  /** 追加一条监测日志，并按需持久化。 */
  async addMonitorLog(logData: MonitorLogInput): Promise<MonitorLogRecord> {
    const log: MonitorLogRecord = {
      id: this.generateId(),
      timestamp: Date.now(),
      ...logData,
    };

    this.monitorLogs.push(log);

    if (this.monitorLogs.length % 10 === 0) {
      await this.saveToFile();
    }

    return log;
  }

  /** 按倒序分页获取监测日志。 */
  getMonitorLogs(limit = 100, offset = 0): MonitorLogRecord[] {
    return this.monitorLogs
      .slice()
      .reverse()
      .slice(offset, offset + limit);
  }

  /** 追加接口日志，并在时间窗口内对相同错误去重。 */
  async addApiLog(logData: ApiLogInput): Promise<ApiLogRecord> {
    const log: ApiLogRecord = {
      id: this.generateId(),
      timestamp: Date.now(),
      category: logData.category || getApiLogCategory(logData.code, logData.status),
      ...logData,
    };
    const canDeduplicate = Boolean(log.platform && log.cookieId && log.error);
    if (canDeduplicate) {
      const duplicate = this.apiLogs.find(
        existing =>
          existing.platform === log.platform &&
          existing.cookieId === log.cookieId &&
          existing.path === log.path &&
          existing.status === log.status &&
          existing.code === log.code &&
          existing.error === log.error &&
          log.timestamp - Number(existing.timestamp || 0) <= API_LOG_DEDUPE_WINDOW_MS,
      );
      if (duplicate) return duplicate;
    }
    this.apiLogs.push(log);
    await this.saveToFile();
    return log;
  }

  /** 按倒序分页获取接口日志。 */
  getApiLogs(limit = 100, offset = 0): ApiLogRecord[] {
    return this.apiLogs
      .slice()
      .reverse()
      .slice(offset, offset + limit);
  }

  /** 生成新的 API Token 明文。 */
  generateApiToken(): string {
    const bytes = nodeCrypto.randomBytes(32);
    return "mapi_" + bytes.toString("base64url");
  }

  /** 创建 API Token 并记录操作日志。 */
  async createApiToken(
    name: string,
    permissions: string[] = [],
    operator = "system",
  ): Promise<StoreResult<ApiTokenRecord>> {
    const id = this.generateId();
    const token = this.generateApiToken();

    const tokenData: ApiTokenRecord = {
      id,
      name,
      token,
      permissions,
      createdAt: Date.now(),
      createdBy: operator,
      lastUsedAt: null,
      usageCount: 0,
    };

    this.apiTokens.set(id, tokenData);
    await this.addLog("api_token_create", `创建API Token: ${name}`, operator);
    await this.saveToFile();

    return { success: true, data: tokenData };
  }

  /** 获取按创建时间倒序排列的 Token 摘要列表。 */
  getApiTokens(): ApiTokenSummary[] {
    return Array.from(this.apiTokens.values())
      .map(t => ({
        id: t.id,
        name: t.name,
        permissions: t.permissions,
        createdAt: t.createdAt,
        createdBy: t.createdBy,
        lastUsedAt: t.lastUsedAt,
        usageCount: t.usageCount,
      }))
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  /** 按 ID 获取完整 API Token 记录。 */
  getApiToken(id: string): ApiTokenRecord | null {
    return this.apiTokens.get(id) || null;
  }

  /** 校验 API Token，并更新其最近使用时间与次数。 */
  validateApiToken(token: string): ValidatedApiToken {
    for (const [id, tokenData] of this.apiTokens) {
      if (tokenData.token === token) {
        tokenData.lastUsedAt = Date.now();
        tokenData.usageCount = (tokenData.usageCount || 0) + 1;
        this.apiTokens.set(id, tokenData);
        return { valid: true, tokenData };
      }
    }
    return { valid: false };
  }

  /** 删除指定 API Token。 */
  async deleteApiToken(id: string, operator = "system"): Promise<StoreResult> {
    const tokenData = this.apiTokens.get(id);
    if (!tokenData) {
      return { success: false, error: "Token不存在" };
    }

    this.apiTokens.delete(id);
    await this.addLog("api_token_delete", `删除API Token: ${tokenData.name}`, operator);
    await this.saveToFile();

    return { success: true };
  }

  /** 更新 API Token 的名称或权限。 */
  async updateApiToken(
    id: string,
    updates: ApiTokenUpdateInput,
    operator = "system",
  ): Promise<StoreResult<ApiTokenRecord>> {
    const tokenData = this.apiTokens.get(id);
    if (!tokenData) {
      return { success: false, error: "Token不存在" };
    }

    if (updates.name) {
      tokenData.name = updates.name;
    }
    if (updates.permissions !== undefined) {
      tokenData.permissions = updates.permissions;
    }

    this.apiTokens.set(id, tokenData);
    await this.addLog("api_token_update", `更新API Token: ${tokenData.name}`, operator);
    await this.saveToFile();

    return { success: true, data: tokenData };
  }
}

/** 全局共享的 DataStore 实例。 */
const store = new DataStore();
await store.init();

export default store;
