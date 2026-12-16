import type { AppPlatform } from "./app.ts";
import type {
  ApiTokenUpdateInput,
  CookieUpdateInput,
  MonitorConfigInput,
  UpdateUserInput,
  WebhookConfigInput,
} from "./store.ts";

/** 管理员登录请求体；启用 2FA 时登录需要额外携带 6 位验证码。 */
export interface AdminLoginBody {
  username: string;
  password: string;
  code?: string;
}

/** 新增 Cookie 请求体。 */
export interface CreateCookieBody {
  platform: AppPlatform;
  cookie: string;
  note?: string;
  skipValidation?: boolean;
}

/** 更新 Cookie 请求体。 */
export interface UpdateCookieBody extends CookieUpdateInput {
  skipValidation?: boolean;
}

/** 只校验、不保存 Cookie 的请求体。 */
export interface ValidateCookieBody {
  platform: AppPlatform;
  cookie: string;
}

/** 向 QQ 音乐滑块验证窗口发送的指针事件。 */
export interface TencentVerificationPointerBody {
  type: "down" | "move" | "up";
  x: number;
  y: number;
}

/** 创建扫码登录会话的请求体。 */
export interface QrCreateBody {
  platform: AppPlatform;
}

/** 查询扫码状态的请求体。 */
export interface QrCheckBody {
  platform: AppPlatform;
  key?: string;
  token?: string;
  qrsig?: string;
}

/** 汽水音乐二次验证桥接请求体；key/token 同时用作能力凭证。 */
export interface QishuiSecondVerifyRequestBody {
  key?: string;
  token?: string;
  request?: Record<string, unknown>;
}

/** 汽水音乐二次验证会话操作请求体。 */
export interface QishuiSecondVerifySessionBody {
  key?: string;
  token?: string;
}

/** 房间私有账号 FM 漫游请求体。 */
export interface RoomFmBody {
  platform?: AppPlatform;
  cookie: string;
  mode?: string;
  excludeIds?: Array<string | number>;
}

/** 提交首页共享 Cookie 的请求体。 */
export interface ContributeCookieBody {
  platform: AppPlatform;
  cookie: string;
  providerName?: string;
  provider?: string;
  revokeToken: string;
}

/** 撤销首页共享 Cookie 的请求体。 */
export interface RevokeContributionBody {
  revokeToken: string;
}

/** 新建后台用户请求体。 */
export interface CreateUserBody {
  username: string;
  password: string;
  role?: "admin" | "user";
}

/** 更新后台用户请求体。 */
export interface UpdateUserBody extends UpdateUserInput {}

/** 修改当前用户资料请求体。 */
export interface UpdateProfileBody extends UpdateUserInput {}

/** 修改当前用户密码请求体。 */
export interface ChangePasswordBody {
  oldPassword: string;
  newPassword: string;
}

/** 设置汽水音乐远程签名服务地址的请求体。 */
export interface QishuiSignerBody {
  url?: string | null;
}

/** 设置平台 FM 优先账号的请求体。 */
export interface FmPriorityBody {
  platform: AppPlatform;
  cookieId?: string | null;
}

/** 修改后台访问路径的请求体。 */
export interface AdminPathBody {
  adminPath: string;
}

/** 更新 Webhook 配置的请求体。 */
export interface WebhookUpdateBody extends WebhookConfigInput {}

/** 更新 Cookie 监测配置的请求体。 */
export interface MonitorUpdateBody extends MonitorConfigInput {}

/** 确认启用 2FA 的请求体。 */
export interface TwoFactorEnableBody {
  code: string;
}

/** 关闭 2FA 的请求体。 */
export interface TwoFactorDisableBody {
  password: string;
}

/** 创建 API Token 的请求体。 */
export interface CreateApiTokenBody {
  name: string;
  permissions?: string[];
}

/** 更新 API Token 的请求体。 */
export interface UpdateApiTokenBody extends ApiTokenUpdateInput {}
