export type PlatformKey = 'netease' | 'tencent' | 'qishui' | 'kugou';

export type IconName =
  | 'dashboard'
  | 'cookie'
  | 'bell'
  | 'key'
  | 'users'
  | 'list'
  | 'globe'
  | 'sliders'
  | 'sun'
  | 'moon'
  | 'auto'
  | 'menu'
  | 'plus'
  | 'search'
  | 'qr'
  | 'refresh'
  | 'check'
  | 'warning'
  | 'copy'
  | 'trash'
  | 'pencil'
  | 'star'
  | 'chevron-down'
  | 'chevron-right'
  | 'shield'
  | 'lock'
  | 'logout'
  | 'clock'
  | 'info'
  | 'x'
  | 'arrow-right'
  | 'user';

export interface Account {
  id: string;
  username: string;
  role: 'admin' | 'user';
}

export interface CookieRecord {
  id: string;
  platform: PlatformKey;
  note: string;
  preview: string;
  raw: string;
  valid: boolean | null;
  vip: boolean;
  svip: boolean;
  canPlayVip: boolean | null;
  active: boolean;
  fmPriority: boolean;
  createdAt: string;
  successCount: number;
  fmCount: number;
  urlErrorCount: number;
  sliderCount: number;
  error: string;
  pendingTencent: boolean;
  tencentCooldownUntil?: string;
}

export interface UserRecord {
  id: string;
  username: string;
  role: 'admin' | 'user';
  createdAt: string;
  lastLoginAt: string | null;
}

export interface OperationLog {
  id: string;
  timestamp: string;
  action: string;
  details: string;
  username: string;
  icon: IconName;
}

export type ApiLogLevel = 'info' | 'warning' | 'error';

export interface ApiLogRecord {
  id: string;
  timestamp: string;
  level: ApiLogLevel;
  method: string;
  path: string;
  query: string;
  status: number;
  durationMs: number;
  platform: PlatformKey | '';
  cookieId: string;
  ip: string;
  ipSource: string;
  code: string;
  error: string;
  params: Record<string, unknown>;
  response: string;
  userAgent: string;
}

export interface TokenRecord {
  id: string;
  name: string;
  token?: string;
  createdAt: string;
  lastUsedAt: string | null;
  usageCount: number;
}

export interface MonitorState {
  enabled: boolean;
  interval: number;
  checkCount: number;
  lastCheckAt: string;
  checking: boolean;
}

export type MonitorLogType =
  | 'check_complete'
  | 'check_error'
  | 'cookie_invalid'
  | 'cookie_refreshed'
  | 'vip_lost'
  | 'vip_unavailable'
  | 'webhook_sent'
  | 'webhook_error';

export interface MonitorLogRecord {
  id: string;
  timestamp: string;
  type: MonitorLogType;
  totalChecked?: number;
  platformName?: string;
  note?: string;
  reason?: string;
  result?: string;
  success?: boolean;
  statusCode?: number;
  error?: string;
}

export interface WebhookConfig {
  enabled: boolean;
  url: string;
  contentType: string;
  headers: string;
  bodyTemplate: string;
}

export interface AppState {
  authenticated: boolean;
  account: Account;
  users: UserRecord[];
  cookies: CookieRecord[];
  logs: OperationLog[];
  operationTotal: number;
  apiLogs: ApiLogRecord[];
  tokens: TokenRecord[];
  monitor: MonitorState;
  monitorLogs: MonitorLogRecord[];
  webhook: WebhookConfig;
  qishuiSignerUrl: string;
  twoFactorEnabled: boolean;
  adminPath: string;
}

export interface SessionRecord {
  id: string;
  username: string;
  role: 'admin' | 'user';
}

export type ToastKind = 'success' | 'error' | 'info';

export type ThemePreference = 'auto' | 'light' | 'dark';
