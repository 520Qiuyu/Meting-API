import type {
  AppState,
  CookieRecord,
  IconName,
  MonitorLogRecord,
  PlatformKey,
  WebhookConfig,
} from '../types';
import { platformInfo } from '../config/platforms';
import { previewOf, randomString } from '../lib/misc';

export type AppAction =
  | { type: 'auth/login'; username: string }
  | { type: 'auth/logout' }
  | {
      type: 'cookie/add';
      platform: PlatformKey;
      raw: string;
      note: string;
      active: boolean;
      skipValidation: boolean;
    }
  | {
      type: 'cookie/update';
      id: string;
      platform: PlatformKey;
      raw: string;
      note: string;
      active: boolean;
      skipValidation: boolean;
    }
  | { type: 'cookie/delete'; id: string }
  | { type: 'cookie/setActive'; id: string; active: boolean }
  | { type: 'cookie/toggleFm'; id: string }
  | { type: 'cookie/verify'; id: string }
  | { type: 'cookie/refresh'; id: string }
  | { type: 'cookie/completeTencent'; id: string }
  | { type: 'user/add'; username: string; role: 'admin' | 'user'; password: string }
  | { type: 'user/update'; id: string; username: string; role: 'admin' | 'user' }
  | { type: 'user/delete'; id: string }
  | { type: 'token/add'; id: string; value: string; name: string }
  | { type: 'token/delete'; id: string }
  | { type: 'monitor/saveSettings'; enabled: boolean; interval: number }
  | { type: 'monitor/saveSigner'; url: string }
  | { type: 'monitor/saveWebhook'; webhook: WebhookConfig }
  | { type: 'monitor/addWebhookTest' }
  | { type: 'monitor/checkNow' }
  | { type: 'settings/updateProfile'; username: string }
  | { type: 'settings/updateAdminPath'; path: string }
  | { type: 'settings/passwordChanged' }
  | { type: 'twoFactor/enable' }
  | { type: 'twoFactor/disable' };

export const createInitialAppState = (state: AppState): AppState => state;

const addOperation = (
  state: AppState,
  action: string,
  details: string,
  icon: IconName,
): AppState => {
  const timestamp = new Date().toISOString();
  return {
    ...state,
    operationTotal: state.operationTotal + 1,
    logs: [
      {
        id: `log_${Date.now().toString(36)}${randomString(6)}`,
        timestamp,
        action,
        details,
        username: state.account.username,
        icon,
      },
      ...state.logs,
    ].slice(0, 12),
  };
};

const pushMonitorLog = (
  logs: MonitorLogRecord[],
  entry: Omit<MonitorLogRecord, 'id' | 'timestamp'>,
): MonitorLogRecord[] =>
  [
    {
      id: `ml_${Date.now().toString(36)}${randomString(5)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    },
    ...logs,
  ].slice(0, 50);

const updateCookie = (
  state: AppState,
  id: string,
  updater: (cookie: CookieRecord) => CookieRecord,
): AppState => ({
  ...state,
  cookies: state.cookies.map((cookie) => (cookie.id === id ? updater(cookie) : cookie)),
});

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'auth/login': {
      const username = action.username.trim();
      const now = new Date().toISOString();
      let users = state.users;
      let account = state.account;
      let isNew = false;
      const existing = users.find((user) => user.username === username);

      if (existing) {
        users = users.map((user) =>
          user.id === existing.id ? { ...user, lastLoginAt: now } : user,
        );
        account = { id: existing.id, username: existing.username, role: existing.role };
      } else {
        isNew = true;
        const created = {
          id: `u_${randomString(10)}`,
          username,
          role: 'admin' as const,
          createdAt: now,
          lastLoginAt: now,
        };
        users = [...users, created];
        account = { id: created.id, username: created.username, role: created.role };
      }

      return addOperation(
        { ...state, authenticated: true, account, users },
        '登录后台',
        isNew ? '首次登录并创建管理员账户（演示）' : '从浏览器登录管理后台',
        'lock',
      );
    }

    case 'auth/logout':
      return { ...state, authenticated: false };

    case 'cookie/add': {
      const cookie: CookieRecord = {
        id: `ck_${action.platform}_${randomString(8)}`,
        platform: action.platform,
        note: action.note,
        raw: action.raw,
        preview: previewOf(action.raw),
        valid: action.skipValidation ? null : true,
        vip: false,
        svip: false,
        canPlayVip: action.skipValidation ? null : true,
        active: action.active,
        fmPriority: false,
        createdAt: new Date().toISOString(),
        successCount: 0,
        fmCount: 0,
        urlErrorCount: 0,
        sliderCount: 0,
        error: '',
        pendingTencent: false,
      };
      const next = { ...state, cookies: [cookie, ...state.cookies] };
      return addOperation(
        next,
        '添加 Cookie',
        `添加${platformInfo(action.platform).name} Cookie「${action.note || '未备注'}」`,
        'plus',
      );
    }

    case 'cookie/update': {
      const existing = state.cookies.find((cookie) => cookie.id === action.id);
      if (!existing) return state;
      const platformName = platformInfo(action.platform).name;
      const next = updateCookie(state, action.id, (cookie) => ({
        ...cookie,
        platform: action.platform,
        raw: action.raw,
        preview: previewOf(action.raw),
        note: action.note,
        active: action.active,
        error: action.skipValidation ? cookie.error : '',
        valid: action.skipValidation ? cookie.valid : true,
        canPlayVip:
          !action.skipValidation && cookie.canPlayVip === null ? true : cookie.canPlayVip,
        pendingTencent: action.platform === 'tencent' ? cookie.pendingTencent : false,
      }));
      return addOperation(
        next,
        '更新 Cookie',
        `${platformName} · ${action.note || '未备注'} 已更新`,
        'pencil',
      );
    }

    case 'cookie/delete': {
      const cookie = state.cookies.find((item) => item.id === action.id);
      if (!cookie) return state;
      return addOperation(
        { ...state, cookies: state.cookies.filter((item) => item.id !== action.id) },
        '删除 Cookie',
        `删除${platformInfo(cookie.platform).name} Cookie「${cookie.note || '未备注'}」`,
        'trash',
      );
    }

    case 'cookie/setActive': {
      const cookie = state.cookies.find((item) => item.id === action.id);
      if (!cookie) return state;
      const next = updateCookie(state, action.id, (item) => ({ ...item, active: action.active }));
      return addOperation(
        next,
        '更新 Cookie',
        `${platformInfo(cookie.platform).name} · ${cookie.note || '未备注'} 已${action.active ? '启用' : '停用'}`,
        'cookie',
      );
    }

    case 'cookie/toggleFm': {
      const cookie = state.cookies.find((item) => item.id === action.id);
      if (!cookie) return state;
      const nextPriority = !cookie.fmPriority;
      const cookies = state.cookies.map((item) => {
        if (item.platform !== cookie.platform) return item;
        if (nextPriority) {
          return { ...item, fmPriority: item.id === action.id };
        }
        return item.id === action.id ? { ...item, fmPriority: false } : item;
      });
      const next = { ...state, cookies };
      return addOperation(
        next,
        nextPriority ? '设置 FM 优先' : '取消 FM 优先',
        `${platformInfo(cookie.platform).name} · ${cookie.note || '未备注'}`,
        'star',
      );
    }

    case 'cookie/verify': {
      const cookie = state.cookies.find((item) => item.id === action.id);
      if (!cookie) return state;
      const next = updateCookie(state, action.id, (item) => ({
        ...item,
        valid: true,
        error: '',
        canPlayVip: item.canPlayVip === null ? true : item.canPlayVip,
        successCount: Number(item.successCount || 0) + 1,
      }));
      return addOperation(
        next,
        '验证 Cookie',
        `${platformInfo(cookie.platform).name} · ${cookie.note || '未备注'} 验证通过`,
        'check',
      );
    }

    case 'cookie/refresh': {
      const cookie = state.cookies.find((item) => item.id === action.id);
      if (!cookie) return state;
      const next = updateCookie(state, action.id, (item) => ({
        ...item,
        createdAt: new Date().toISOString(),
        valid: true,
        error: '',
      }));
      return addOperation(
        next,
        '刷新 Cookie',
        `QQ 音乐 · ${cookie.note || '未备注'} 凭证已刷新`,
        'refresh',
      );
    }

    case 'cookie/completeTencent': {
      const cookie = state.cookies.find((item) => item.id === action.id);
      if (!cookie) return state;
      const next = updateCookie(state, action.id, (item) => ({
        ...item,
        pendingTencent: false,
        valid: true,
        error: '',
        canPlayVip: true,
        sliderCount: Number(item.sliderCount || 0) + 1,
      }));
      return addOperation(
        next,
        '完成滑块验证',
        `QQ 音乐 · ${cookie.note || '未备注'} 验证完成`,
        'shield',
      );
    }

    case 'user/add': {
      if (action.password.length < 8) return state;
      const user = {
        id: `u_${randomString(10)}`,
        username: action.username,
        role: action.role,
        createdAt: new Date().toISOString(),
        lastLoginAt: null,
      };
      return addOperation(
        { ...state, users: [...state.users, user] },
        '添加用户',
        `添加${action.role === 'admin' ? '管理员' : '普通用户'}「${action.username}」`,
        'users',
      );
    }

    case 'user/update': {
      const target = state.users.find((user) => user.id === action.id);
      if (!target) return state;
      const oldName = target.username;
      const users = state.users.map((user) =>
        user.id === action.id ? { ...user, username: action.username, role: action.role } : user,
      );
      const account =
        state.account.id === action.id
          ? { ...state.account, username: action.username, role: action.role }
          : state.account;
      return addOperation(
        { ...state, users, account },
        '更新用户',
        `将「${oldName}」更新为「${action.username}」`,
        'users',
      );
    }

    case 'user/delete': {
      const target = state.users.find((user) => user.id === action.id);
      if (!target || target.id === state.account.id) return state;
      return addOperation(
        { ...state, users: state.users.filter((user) => user.id !== action.id) },
        '删除用户',
        `删除用户「${target.username}」`,
        'trash',
      );
    }

    case 'token/add': {
      const token = {
        id: action.id,
        name: action.name,
        token: action.value,
        createdAt: new Date().toISOString(),
        lastUsedAt: null,
        usageCount: 0,
      };
      return addOperation(
        { ...state, tokens: [token, ...state.tokens] },
        '创建 API Token',
        `创建了令牌「${action.name}」`,
        'key',
      );
    }

    case 'token/delete': {
      const token = state.tokens.find((item) => item.id === action.id);
      if (!token) return state;
      return addOperation(
        { ...state, tokens: state.tokens.filter((item) => item.id !== action.id) },
        '删除 API Token',
        `删除令牌「${token.name}」`,
        'trash',
      );
    }

    case 'monitor/saveSettings': {
      const next = {
        ...state,
        monitor: { ...state.monitor, enabled: action.enabled, interval: action.interval },
      };
      return addOperation(
        next,
        '更新监测设置',
        `定时监测已${action.enabled ? '启用' : '关闭'}，检查间隔 ${action.interval} 分钟`,
        'sliders',
      );
    }

    case 'monitor/saveSigner': {
      const next = { ...state, qishuiSignerUrl: action.url };
      return addOperation(
        next,
        '更新汽水签名服务',
        action.url ? `签名接口地址更新为 ${action.url}` : '切换为本地签名模式',
        'sliders',
      );
    }

    case 'monitor/saveWebhook': {
      const next = { ...state, webhook: action.webhook };
      return addOperation(
        next,
        '更新 Webhook',
        `${action.webhook.enabled ? '启用' : '关闭'} Webhook 通知${action.webhook.url ? ` · ${action.webhook.url}` : ''}`,
        'bell',
      );
    }

    case 'monitor/addWebhookTest': {
      return {
        ...state,
        monitorLogs: pushMonitorLog(state.monitorLogs, {
          type: 'webhook_sent',
          success: true,
          statusCode: 200,
        }),
      };
    }

    case 'monitor/checkNow': {
      const invalid = state.cookies.filter((cookie) => cookie.valid === false);
      let monitorLogs = state.monitorLogs;
      invalid.forEach((cookie) => {
        monitorLogs = pushMonitorLog(monitorLogs, {
          type: 'cookie_invalid',
          platformName: platformInfo(cookie.platform).name,
          note: cookie.note || '未备注',
          reason: cookie.error || 'Cookie 已失效',
        });
      });
      monitorLogs = pushMonitorLog(monitorLogs, {
        type: 'check_complete',
        totalChecked: state.cookies.length,
      });

      const valid = state.cookies.filter((cookie) => cookie.valid === true).length;
      const unverified = state.cookies.filter(
        (cookie) => cookie.valid !== true && cookie.valid !== false,
      ).length;
      const next: AppState = {
        ...state,
        monitor: {
          ...state.monitor,
          checkCount: state.monitor.checkCount + 1,
          lastCheckAt: new Date().toISOString(),
        },
        monitorLogs,
      };
      return addOperation(
        next,
        '立即检查 Cookie',
        `完成手动检查：${valid} 个有效、${invalid.length} 个失效、${unverified} 个未验证`,
        'bell',
      );
    }

    case 'settings/updateProfile': {
      const oldName = state.account.username;
      const users = state.users.map((user) =>
        user.id === state.account.id ? { ...user, username: action.username } : user,
      );
      const account = { ...state.account, username: action.username };
      return addOperation(
        { ...state, users, account },
        '修改用户名',
        `用户名由「${oldName}」修改为「${action.username}」`,
        'user',
      );
    }

    case 'settings/updateAdminPath': {
      const next = { ...state, adminPath: action.path };
      return addOperation(
        next,
        '更新安全设置',
        `管理后台路径更新为 ${action.path}`,
        'shield',
      );
    }

    case 'settings/passwordChanged':
      return addOperation(
        state,
        '修改密码',
        '更新了当前账户的登录密码',
        'lock',
      );

    case 'twoFactor/enable':
      return addOperation(
        { ...state, twoFactorEnabled: true },
        '启用双因素认证',
        '已为当前账户启用 TOTP 双因素认证',
        'shield',
      );

    case 'twoFactor/disable':
      return addOperation(
        { ...state, twoFactorEnabled: false },
        '禁用双因素认证',
        '关闭了当前账户的 TOTP 双因素认证',
        'shield',
      );

    default:
      return state;
  }
}
