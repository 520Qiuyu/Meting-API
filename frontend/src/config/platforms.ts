import type { IconName, PlatformKey } from '../types';

export interface PlatformMeta {
  name: string;
  short: string;
  glyph: string;
  className: string;
}

export const PLATFORMS: Record<PlatformKey, PlatformMeta> = {
  netease: { name: '网易云音乐', short: '网易云', glyph: '网', className: 'platform-netease' },
  tencent: { name: 'QQ 音乐', short: 'QQ 音乐', glyph: 'QQ', className: 'platform-tencent' },
  qishui: { name: '汽水音乐', short: '汽水', glyph: '汽', className: 'platform-qishui' },
  kugou: { name: '酷狗音乐', short: '酷狗', glyph: '酷', className: 'platform-kugou' },
};

export const PLATFORM_ORDER: PlatformKey[] = ['netease', 'tencent', 'qishui', 'kugou'];

export const platformInfo = (platform: PlatformKey | string): PlatformMeta =>
  PLATFORMS[platform as PlatformKey] ?? {
    name: platform || '未知平台',
    short: platform || '未知',
    glyph: '?',
    className: 'platform-unknown',
  };

export interface QrPlatformMeta {
  instruction: string;
  waiting: string;
  hint: string;
}

export const QR_PLATFORMS: Record<PlatformKey, QrPlatformMeta> = {
  netease: {
    instruction: '请使用网易云音乐 App 扫码',
    waiting: '等待网易云音乐 App 扫码…',
    hint: '登录凭证仅用于获取歌曲与歌词，保存在本机数据目录中。',
  },
  tencent: {
    instruction: '请使用 QQ 音乐 App 扫码',
    waiting: '等待 QQ 音乐 App 扫码…',
    hint: 'App 扫码会携带设备指纹，可自动续期并稳定识别会员权益。',
  },
  qishui: {
    instruction: '请使用汽水音乐 App 扫码',
    waiting: '等待汽水音乐 App 扫码…',
    hint: '扫码成功后会写入 sessionid 等凭证，用于后续音频解析。',
  },
  kugou: {
    instruction: '请使用酷狗音乐 App 扫码',
    waiting: '等待酷狗音乐 App 扫码…',
    hint: '扫码成功后会保存 token、userid 与设备标识，用于 VIP 音质校验。',
  },
};

export interface RouteMeta {
  label: string;
  icon: IconName;
  group: '工作台' | '凭证' | '记录' | '系统';
  path: string;
}

export const CONSOLE_ROUTES: RouteMeta[] = [
  { path: '/dashboard', label: '仪表盘', icon: 'dashboard', group: '工作台' },
  { path: '/cookies', label: 'Cookie 管理', icon: 'cookie', group: '凭证' },
  { path: '/monitor', label: 'Cookie 监测', icon: 'bell', group: '凭证' },
  { path: '/tokens', label: 'API Token', icon: 'key', group: '凭证' },
  { path: '/logs', label: '操作日志', icon: 'list', group: '记录' },
  { path: '/api-logs', label: '接口日志', icon: 'globe', group: '记录' },
  { path: '/users', label: '用户管理', icon: 'users', group: '系统' },
  { path: '/settings', label: '设置', icon: 'sliders', group: '系统' },
];

export const ROUTE_GROUPS: Array<{ label: RouteMeta['group']; items: RouteMeta[] }> = [
  '工作台',
  '凭证',
  '记录',
  '系统',
].map((label) => ({
  label: label as RouteMeta['group'],
  items: CONSOLE_ROUTES.filter((route) => route.group === label),
}));

export const findRouteMeta = (pathname: string): RouteMeta | undefined =>
  CONSOLE_ROUTES.find((route) => pathname === route.path || pathname.startsWith(`${route.path}/`));
