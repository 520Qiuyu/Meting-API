/* ==========================================================================
   Meting Console · Apple 风格原型交互
   纯静态演示：不发起真实网络请求，所有数据保存在页面内存中。
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     基础工具
     ------------------------------------------------------------------------ */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const icon = (name, extraClass = '') =>
    `<svg class="icon${extraClass ? ` ${extraClass}` : ''}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  const escapeHtml = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));

  const pad = (value) => String(value).padStart(2, '0');
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const formatNumber = (value) => Number(value || 0).toLocaleString('zh-CN');

  const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();
  const hoursAgo = (hours) => minutesAgo(hours * 60);
  const daysAgo = (days) => hoursAgo(days * 24);

  const storage = {
    get(key) {
      try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch { /* 无痕模式 / file:// 限制 */ }
    },
  };

  const setText = (selector, text) => {
    const el = $(selector);
    if (el) el.textContent = text;
  };

  const setHtml = (selector, html) => {
    const el = $(selector);
    if (el) el.innerHTML = html;
  };

  const formatDateTime = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    const now = new Date();
    const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((dayStart(now) - dayStart(date)) / 86400000);
    const hm = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
    if (diffDays === 0) return `今天 ${hm}`;
    if (diffDays === 1) return `昨天 ${hm}`;
    const monthDay = `${date.getMonth() + 1}月${date.getDate()}日`;
    if (date.getFullYear() === now.getFullYear()) return `${monthDay} ${hm}`;
    return `${date.getFullYear()}年${monthDay} ${hm}`;
  };

  const formatFullDateTime = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
      `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  };

  const relativeTime = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    const diff = Date.now() - date.getTime();
    if (diff < 60000) return '刚刚';
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${minutes} 分钟前`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} 小时前`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} 天前`;
    return formatDateTime(value);
  };

  const prettyJson = (value) => {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) return '';
      try { return JSON.stringify(JSON.parse(trimmed), null, 2); } catch { return value; }
    }
    try { return JSON.stringify(value, null, 2); } catch { return String(value ?? ''); }
  };

  const randomString = (length) => {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const bytes = new Uint8Array(length);
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes, (byte) => chars[byte % chars.length]).join('');
  };

  const previewOf = (raw) => {
    const text = String(raw || '').replace(/\s+/g, ' ').trim();
    return text.length > 42 ? `${text.slice(0, 34)}…${text.slice(-6)}` : text;
  };

  const mulberry32 = (seed) => {
    let t = seed >>> 0;
    return () => {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  };

  /**
   * 生成一张视觉上接近二维码的演示图，仅用于原型展示。
   * 不包含真实登录链接，不应被扫码使用。
   */
  const qrSvg = (seed) => {
    const size = 25;
    const rand = mulberry32(seed);
    const inFinder = (x, y) =>
      (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
    const parts = [`<rect x="-2" y="-2" width="${size + 4}" height="${size + 4}" fill="#ffffff"/>`];

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (inFinder(x, y)) continue;
        if (rand() > 0.51) {
          parts.push(`<rect x="${x}" y="${y}" width="1" height="1" rx=".26" fill="#161617"/>`);
        }
      }
    }

    const finder = (x, y) =>
      `<rect x="${x}" y="${y}" width="7" height="7" rx=".8" fill="#161617"/>` +
      `<rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#ffffff"/>` +
      `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".45" fill="#161617"/>`;

    parts.push(finder(0, 0), finder(size - 7, 0), finder(0, size - 7));

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${size + 4} ${size + 4}" ` +
      `role="img" aria-label="演示二维码">${parts.join('')}</svg>`;
  };

  /* ------------------------------------------------------------------------
     平台、页面、文案配置
     ------------------------------------------------------------------------ */
  const PLATFORMS = {
    netease: { name: '网易云音乐', short: '网易云', glyph: '网', className: 'platform-netease' },
    tencent: { name: 'QQ 音乐', short: 'QQ 音乐', glyph: 'QQ', className: 'platform-tencent' },
    qishui: { name: '汽水音乐', short: '汽水', glyph: '汽', className: 'platform-qishui' },
    kugou: { name: '酷狗音乐', short: '酷狗', glyph: '酷', className: 'platform-kugou' },
  };

  const platformInfo = (platform) =>
    PLATFORMS[platform] || { name: platform || '未知平台', short: platform || '未知', glyph: '?', className: 'platform-unknown' };

  const VIEWS = {
    dashboard: { label: '仪表盘' },
    cookies: { label: 'Cookie 管理' },
    monitor: { label: 'Cookie 监测' },
    tokens: { label: 'API Token' },
    logs: { label: '操作日志' },
    apiLogs: { label: '接口日志' },
    users: { label: '用户管理' },
    settings: { label: '设置' },
  };

  const QR_PLATFORMS = {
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

  const AVATAR_PALETTE = [
    ['#7bb8ff', '#5856d6'],
    ['#ffc36b', '#ff9500'],
    ['#7be0a5', '#248a3d'],
    ['#d7a1ff', '#8944ab'],
    ['#ff9e9a', '#d70015'],
  ];

  /* ------------------------------------------------------------------------
     演示数据
     ------------------------------------------------------------------------ */
  let logCounter = 10;
  let monitorLogCounter = 8;

  const state = {
    section: 'dashboard',
    themePreference: 'auto',

    account: { id: 'u_admin', username: 'admin', role: 'admin' },
    twoFactorEnabled: false,
    adminPath: 'admin',

    cookies: [
      {
        id: 'ck_netease_01', platform: 'netease', note: '主力 · 黑胶 VIP',
        preview: 'MUSIC_U=00e7…9a3f; __csrf=…',
        raw: 'MUSIC_U=demo_00e7c3a19b2f4d5e6f7a8b9c0d1e2f3a9a3f; __csrf=demo_csrf_token',
        valid: true, vip: true, svip: false, canPlayVip: true, active: true, fmPriority: true,
        createdAt: daysAgo(6), successCount: 1842, fmCount: 286, urlErrorCount: 3, sliderCount: 0,
        error: '', pendingTencent: false,
      },
      {
        id: 'ck_tencent_01', platform: 'tencent', note: 'QQ 音乐 · SVIP',
        preview: 'uin=o123…; qqmusic_key=…',
        raw: 'uin=o1234567890; qqmusic_key=Q_H_L_demo_key_9f3a2c; qm_keyst=Q_H_L_demo',
        valid: true, vip: true, svip: true, canPlayVip: true, active: true, fmPriority: false,
        createdAt: daysAgo(3), successCount: 1268, fmCount: 195, urlErrorCount: 3, sliderCount: 2,
        error: '', pendingTencent: true,
      },
      {
        id: 'ck_qishui_01', platform: 'qishui', note: '汽水 · 日常',
        preview: 'sessionid=…; uid_tt=…',
        raw: 'sessionid=demo_session_5e2f; sessionid_ss=demo_ss; uid_tt=demo_uid',
        valid: true, vip: false, svip: false, canPlayVip: false, active: true, fmPriority: false,
        createdAt: daysAgo(1), successCount: 521, fmCount: 84, urlErrorCount: 0, sliderCount: 0,
        error: '', pendingTencent: false,
      },
      {
        id: 'ck_kugou_01', platform: 'kugou', note: '酷狗 · 备用',
        preview: 'token=…; userid=…',
        raw: 'token=demo_token_expired; userid=123456789; vip_token=demo_vip; KUGOU_API_MID=demo_mid',
        valid: false, vip: false, svip: false, canPlayVip: false, active: false, fmPriority: false,
        createdAt: daysAgo(12), successCount: 64, fmCount: 7, urlErrorCount: 12, sliderCount: 0,
        error: 'Cookie 已失效：token 已过期', pendingTencent: false,
      },
      {
        id: 'ck_netease_02', platform: 'netease', note: '小号 · 未验证',
        preview: 'MUSIC_U=…; NMTID=…',
        raw: 'MUSIC_U=demo_backup_session; NMTID=demo_nmtid',
        valid: null, vip: false, svip: false, canPlayVip: null, active: true, fmPriority: false,
        createdAt: hoursAgo(2), successCount: 0, fmCount: 0, urlErrorCount: 0, sliderCount: 0,
        error: '', pendingTencent: false,
      },
    ],

    users: [
      { id: 'u_admin', username: 'admin', role: 'admin', createdAt: daysAgo(395), lastLoginAt: minutesAgo(1) },
      { id: 'u_qiuyu', username: 'qiuyu', role: 'admin', createdAt: daysAgo(210), lastLoginAt: hoursAgo(3) },
      { id: 'u_opsbot', username: 'ops-bot', role: 'user', createdAt: daysAgo(90), lastLoginAt: minutesAgo(47) },
    ],

    logs: [
      { id: 'log_1', timestamp: minutesAgo(2), action: '验证 Cookie', details: '网易云音乐 · 主力 · 黑胶 VIP 验证通过', username: 'admin', icon: 'check' },
      { id: 'log_2', timestamp: minutesAgo(14), action: '创建 API Token', details: '创建了令牌「CI 部署」', username: 'admin', icon: 'key' },
      { id: 'log_3', timestamp: minutesAgo(31), action: '更新监测设置', details: '检查间隔调整为 60 分钟', username: 'admin', icon: 'sliders' },
      { id: 'log_4', timestamp: minutesAgo(58), action: '添加 Cookie', details: '添加汽水音乐 Cookie「汽水 · 日常」', username: 'admin', icon: 'plus' },
      { id: 'log_5', timestamp: minutesAgo(95), action: '登录后台', details: '从浏览器登录管理后台', username: 'admin', icon: 'lock' },
      { id: 'log_6', timestamp: minutesAgo(240), action: '更新 Webhook', details: '更新通知地址与自定义 Headers', username: 'qiuyu', icon: 'bell' },
      { id: 'log_7', timestamp: minutesAgo(310), action: '验证 Cookie', details: 'QQ 音乐 · SVIP 验证通过', username: 'qiuyu', icon: 'check' },
      { id: 'log_8', timestamp: minutesAgo(420), action: '更新安全设置', details: '管理后台路径保持为 admin', username: 'admin', icon: 'shield' },
      { id: 'log_9', timestamp: daysAgo(1), action: '删除 Cookie', details: '删除酷狗音乐备用凭证的旧记录', username: 'qiuyu', icon: 'trash' },
      { id: 'log_10', timestamp: daysAgo(2), action: '更新用户', details: '将 ops-bot 的角色调整为普通用户', username: 'admin', icon: 'users' },
    ],
    operationTotal: 126,
    logSearch: '',

    apiLogs: [
      {
        id: 'api_1', timestamp: minutesAgo(1), level: 'error', method: 'GET', path: '/api',
        query: 'server=tencent&type=url&id=0039MnYb0qxYhV', status: 502, durationMs: 1204,
        platform: 'tencent', cookieId: 'ck_tencent_01', ip: '203.0.113.24', ipSource: 'X-Forwarded-For',
        code: 'MUSIC_ACCOUNT_UNAVAILABLE', error: 'QQ 音乐账号需要滑块验证',
        params: { server: 'tencent', type: 'url', id: '0039MnYb0qxYhV', quality: 320 },
        response: '{"success":false,"error":"QQ 音乐账号需要滑块验证","code":"MUSIC_ACCOUNT_UNAVAILABLE"}',
        userAgent: 'Meting-API/1.0',
      },
      {
        id: 'api_2', timestamp: minutesAgo(2), level: 'info', method: 'GET', path: '/api',
        query: 'server=netease&type=url&id=33894312', status: 200, durationMs: 318,
        platform: 'netease', cookieId: 'ck_netease_01', ip: '203.0.113.24', ipSource: 'X-Forwarded-For',
        code: 'OK', error: '',
        params: { server: 'netease', type: 'url', id: '33894312', quality: 320 },
        response: '{"success":true,"data":{"url":"https://m10.music.126.net/…/demo.mp3","br":320000,"size":9842311}}',
        userAgent: 'Meting-API/1.0',
      },
      {
        id: 'api_3', timestamp: minutesAgo(4), level: 'info', method: 'POST', path: '/admin/cookies',
        query: '', status: 201, durationMs: 642,
        platform: 'qishui', cookieId: 'ck_qishui_01', ip: '198.51.100.17', ipSource: 'socket',
        code: 'VALIDATION_OK', error: '',
        params: { platform: 'qishui', note: '汽水 · 日常', cookie: 'sessionid=••••••••' },
        response: '{"success":true,"data":{"id":"ck_qishui_01","valid":true}}',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      },
      {
        id: 'api_4', timestamp: minutesAgo(6), level: 'warning', method: 'GET', path: '/admin/tokens',
        query: '', status: 401, durationMs: 2,
        platform: '', cookieId: '', ip: '198.51.100.17', ipSource: 'socket',
        code: 'API_TOKEN_REQUIRED', error: '',
        params: { header: 'Authorization: Bearer ••••' },
        response: '{"success":false,"error":"需要 API Token 授权（Authorization: Bearer <token>）","code":"API_TOKEN_REQUIRED"}',
        userAgent: 'curl/8.7.1',
      },
      {
        id: 'api_5', timestamp: minutesAgo(9), level: 'info', method: 'GET', path: '/admin/cookies',
        query: '', status: 200, durationMs: 8,
        platform: '', cookieId: '', ip: '::ffff:127.0.0.1', ipSource: 'socket',
        code: 'OK', error: '',
        params: {},
        response: '{"success":true,"data":[{"id":"ck_netease_01","valid":true}]}',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
      {
        id: 'api_6', timestamp: minutesAgo(12), level: 'error', method: 'GET', path: '/test',
        query: '', status: 500, durationMs: 5,
        platform: '', cookieId: '', ip: '::ffff:127.0.0.1', ipSource: 'socket',
        code: 'INTERNAL_ERROR', error: '上游服务超时（模拟）',
        params: { echo: '1' },
        response: '{"success":false,"error":"上游服务超时（模拟）","code":"INTERNAL_ERROR"}',
        userAgent: 'Meting-API/1.0',
      },
      {
        id: 'api_7', timestamp: minutesAgo(21), level: 'info', method: 'GET', path: '/audio/qishui',
        query: 'id=7462931', status: 200, durationMs: 842,
        platform: 'qishui', cookieId: 'ck_qishui_01', ip: '203.0.113.88', ipSource: 'CF-Connecting-IP',
        code: 'OK', error: '',
        params: { id: '7462931' },
        response: '二进制音频流 · audio/mpeg · 4.2 MB',
        userAgent: 'Meting-API/1.0',
      },
      {
        id: 'api_8', timestamp: minutesAgo(35), level: 'warning', method: 'POST', path: '/admin/cookies/ck_kugou_01/verify',
        query: '', status: 400, durationMs: 233,
        platform: 'kugou', cookieId: 'ck_kugou_01', ip: '198.51.100.17', ipSource: 'socket',
        code: 'VALIDATION_FAILED', error: 'Cookie 已失效：token 已过期',
        params: { cookieId: 'ck_kugou_01' },
        response: '{"success":false,"error":"Cookie 已失效：token 已过期","code":"VALIDATION_FAILED"}',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      },
      {
        id: 'api_9', timestamp: minutesAgo(48), level: 'info', method: 'GET', path: '/',
        query: '', status: 200, durationMs: 12,
        platform: '', cookieId: '', ip: '203.0.113.24', ipSource: 'X-Real-IP',
        code: 'OK', error: '',
        params: {},
        response: 'text/html · 12.4 KB',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
      {
        id: 'api_10', timestamp: minutesAgo(63), level: 'info', method: 'GET', path: '/admin/monitor/status',
        query: '', status: 200, durationMs: 3,
        platform: '', cookieId: '', ip: '::1', ipSource: 'socket',
        code: 'OK', error: '',
        params: {},
        response: '{"success":true,"data":{"isRunning":true,"checkCount":128}}',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      },
    ],
    apiFilter: 'all',

    tokens: [
      { id: 'tk_9f2c1a7b8d3e4f56', name: '自动化脚本', createdAt: daysAgo(20), lastUsedAt: minutesAgo(112), usageCount: 1284 },
      { id: 'tk_7b4e0d9c2a6f5e31', name: 'CI 部署', createdAt: daysAgo(9), lastUsedAt: hoursAgo(26), usageCount: 86 },
    ],

    monitor: {
      enabled: true,
      interval: 60,
      checkCount: 128,
      lastCheckAt: minutesAgo(6),
      checking: false,
    },
    monitorLogs: [
      { id: 'ml_1', timestamp: minutesAgo(6), type: 'check_complete', totalChecked: 5 },
      { id: 'ml_2', timestamp: minutesAgo(6), type: 'cookie_invalid', platformName: '酷狗音乐', note: '酷狗 · 备用', reason: 'token 已过期' },
      { id: 'ml_3', timestamp: minutesAgo(42), type: 'webhook_sent', success: true, statusCode: 200 },
      { id: 'ml_4', timestamp: minutesAgo(60), type: 'check_complete', totalChecked: 5 },
      { id: 'ml_5', timestamp: minutesAgo(118), type: 'cookie_refreshed', platformName: 'QQ 音乐', note: 'QQ 音乐 · SVIP', result: '凭证已刷新' },
      { id: 'ml_6', timestamp: minutesAgo(180), type: 'check_error', error: 'Webhook 请求超时（5000 ms）' },
      { id: 'ml_7', timestamp: minutesAgo(240), type: 'vip_unavailable', platformName: '汽水音乐', note: '汽水 · 日常', reason: '当前账号未开通 VIP' },
      { id: 'ml_8', timestamp: minutesAgo(300), type: 'webhook_sent', success: false, statusCode: 502 },
    ],
    webhook: {
      enabled: true,
      url: 'https://hooks.example.com/services/meting',
      contentType: 'application/json',
      headers: '{\n  "Authorization": "Bearer demo-webhook-token"\n}',
      bodyTemplate: '',
    },
    qishuiSignerUrl: '',

    cookieFilter: 'all',
    cookieSearch: '',
    qrPlatform: 'netease',
    qrSeed: 0,

    tencentId: null,
    captcha: { value: 0, done: false },
  };

  /* ------------------------------------------------------------------------
     主题
     ------------------------------------------------------------------------ */
  const THEME_KEY = 'meting-proto-theme';
  const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');

  const normalizeTheme = (value) => (['auto', 'light', 'dark'].includes(value) ? value : 'auto');

  const applyTheme = (preference, persist = false) => {
    const pref = normalizeTheme(preference);
    state.themePreference = pref;
    const resolved = pref === 'auto' ? (darkMedia.matches ? 'dark' : 'light') : pref;
    document.documentElement.dataset.theme = resolved;
    $$('[data-theme-choice]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === pref));
    });
    if (persist) storage.set(THEME_KEY, pref);
  };

  if (typeof darkMedia.addEventListener === 'function') {
    darkMedia.addEventListener('change', () => {
      if (state.themePreference === 'auto') applyTheme('auto');
    });
  } else if (typeof darkMedia.addListener === 'function') {
    darkMedia.addListener(() => {
      if (state.themePreference === 'auto') applyTheme('auto');
    });
  }

  /* ------------------------------------------------------------------------
     通用 UI：toast / modal / 确认框 / 剪贴板
     ------------------------------------------------------------------------ */
  const toastRegion = $('#toastRegion');

  const showToast = (message, type = 'success') => {
    if (!toastRegion) return;
    const iconName = type === 'error' ? 'warning' : type === 'info' ? 'info' : 'check';
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
    toast.innerHTML = `${icon(iconName)}<span>${escapeHtml(message)}</span>`;
    toastRegion.appendChild(toast);
    while (toastRegion.children.length > 4) toastRegion.firstElementChild.remove();
    window.setTimeout(() => {
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 300);
    }, 3200);
  };

  const modalOpeners = new Map();

  const getOpenModals = () => $$('.modal.is-open');
  const getTopModal = () => {
    const open = getOpenModals();
    return open.length ? open[open.length - 1] : null;
  };

  const getFocusable = (root) =>
    $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', root)
      .filter((el) => el.getClientRects().length > 0 && el.getAttribute('aria-hidden') !== 'true');

  const openModal = (id) => {
    const modal = document.getElementById(id);
    if (!modal || modal.classList.contains('is-open')) return;

    const active = document.activeElement;
    modalOpeners.set(id, active && typeof active.focus === 'function' ? active : null);

    modal.classList.add('is-open');
    modal.removeAttribute('aria-hidden');
    document.body.classList.add('modal-open');

    const appShell = $('#appShell');
    const loginView = $('#loginView');
    if (appShell) appShell.inert = true;
    if (loginView) loginView.inert = true;

    const preferred = modal.querySelector(
      'input[type="text"]:not([disabled]), input[type="url"]:not([disabled]), input[type="password"]:not([disabled]), ' +
      'input[type="search"]:not([disabled]), input[type="number"]:not([disabled]), textarea:not([disabled]), select:not([disabled]), [data-autofocus]'
    );
    const target = preferred || getFocusable(modal)[0] || modal.querySelector('.modal-card');

    window.requestAnimationFrame(() => {
      if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
    });
  };

  const closeModal = (id, { restoreFocus = true } = {}) => {
    const modal = document.getElementById(id);
    if (!modal || !modal.classList.contains('is-open')) return;

    const opener = modalOpeners.get(id);
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modalOpeners.delete(id);

    if (!getOpenModals().length) {
      document.body.classList.remove('modal-open');
      const appShell = $('#appShell');
      const loginView = $('#loginView');
      if (appShell) appShell.inert = false;
      if (loginView) loginView.inert = false;

      if (restoreFocus && opener && opener.isConnected) {
        window.setTimeout(() => opener.focus({ preventScroll: true }), 40);
      }
    }
  };

  const closeAllModals = () => {
    getOpenModals().forEach((modal) => modal.classList.remove('is-open'));
    modalOpeners.clear();
    document.body.classList.remove('modal-open');
    const appShell = $('#appShell');
    const loginView = $('#loginView');
    if (appShell) appShell.inert = false;
    if (loginView) loginView.inert = false;
  };

  const copyText = async (text, successMessage = '已复制到剪贴板') => {
    if (!text) {
      showToast('没有可复制的内容', 'error');
      return;
    }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        showToast(successMessage);
        return;
      }
      throw new Error('clipboard unavailable');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        showToast(successMessage);
      } catch {
        showToast('复制失败，请手动选择文本复制', 'error');
      }
      textarea.remove();
    }
  };

  let pendingConfirm = null;

  const confirmAction = ({ title, message, confirmLabel = '确认', tone = 'danger', onConfirm }) => {
    const modal = $('#confirmModal');
    if (!modal) return;
    setText('#confirmTitle', title);
    setText('#confirmMessage', message);
    const button = $('#confirmBtn');
    button.textContent = confirmLabel;
    button.className = `btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`;
    const iconTile = $('#confirmIcon');
    iconTile.className = `icon-tile ${tone === 'danger' ? 'tone-red' : 'tone-blue'}`;
    iconTile.innerHTML = icon(tone === 'danger' ? 'warning' : 'info');
    pendingConfirm = onConfirm;
    openModal('confirmModal');
    window.setTimeout(() => {
      const cancelButton = modal.querySelector('.modal-foot [data-close]');
      if (cancelButton) cancelButton.focus({ preventScroll: true });
    }, 160);
  };

  const modalButtonBusy = (button, busy) => {
    if (!button) return;
    button.classList.toggle('is-busy', busy);
    if ('disabled' in button) button.disabled = busy;
  };

  const getButtonOpener = (event) => event?.currentTarget || event?.target || null;

  /* ------------------------------------------------------------------------
     小部件生成
     ------------------------------------------------------------------------ */
  const avatarHtml = (name) => {
    const text = String(name || '?');
    let hash = 0;
    for (const ch of text) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
    const [a, b] = AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
    return `<span class="avatar" style="--avatar-a:${a};--avatar-b:${b}">${escapeHtml(text.slice(0, 1).toUpperCase())}</span>`;
  };

  const cookieStatusBadge = (cookie) => {
    if (cookie.valid === true) {
      const suffix = cookie.svip ? ' · SVIP' : cookie.vip ? ' · VIP' : '';
      return `<span class="badge badge-success"><span class="badge-dot"></span>有效${suffix}</span>`;
    }
    if (cookie.valid === false) {
      return `<span class="badge badge-error"><span class="badge-dot"></span>失效</span>`;
    }
    return `<span class="badge badge-warning"><span class="badge-dot"></span>未验证</span>`;
  };

  const vipLineHtml = (cookie) => {
    if (cookie.canPlayVip === true) return `<span class="vip-line is-ok">${icon('check')}可播放 VIP 音乐</span>`;
    if (cookie.canPlayVip === false) return `<span class="vip-line is-no">${icon('x')}不可播放 VIP 音乐</span>`;
    return '';
  };

  const levelBadge = (level) => {
    const map = {
      error: { label: '错误', className: 'badge-error' },
      warning: { label: '警告', className: 'badge-warning' },
      info: { label: '信息', className: 'badge-neutral' },
    };
    const item = map[level] || map.info;
    return `<span class="badge ${item.className}"><span class="badge-dot"></span>${item.label}</span>`;
  };

  const statusCodeClass = (status) => {
    if (status >= 500) return 'code-5xx';
    if (status >= 400) return 'code-4xx';
    if (status >= 300) return 'code-3xx';
    return 'code-2xx';
  };

  const syncPressed = (selector, dataKey, value) => {
    $$(selector).forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset[dataKey] === value));
    });
  };

  /* ------------------------------------------------------------------------
     仪表盘
     ------------------------------------------------------------------------ */
  const renderDashboard = () => {
    const cookies = state.cookies;
    const total = cookies.length;
    const validCount = cookies.filter((cookie) => cookie.valid === true).length;
    const platformCount = new Set(cookies.map((cookie) => cookie.platform)).size;
    const adminCount = state.users.filter((user) => user.role === 'admin').length;
    const userCount = state.users.length;
    const recent24h = state.logs.filter((log) => Date.now() - new Date(log.timestamp).getTime() < 86400000).length;

    setText('#statCookies', formatNumber(total));
    setText('#statCookiesMeta', `覆盖 ${platformCount} 个音乐平台`);
    setText('#statValid', formatNumber(validCount));
    setText('#statValidMeta', total ? `${validCount} / ${total} 正在提供服务` : '暂无 Cookie 凭证');
    setText('#statUsers', formatNumber(userCount));
    setText('#statUsersMeta', `${adminCount} 位管理员 · ${userCount - adminCount} 位普通用户`);
    setText('#statLogs', formatNumber(state.operationTotal));
    setText('#statLogsMeta', recent24h ? `最近 24 小时有 ${recent24h} 条新记录` : '今天暂无新增记录');

    const hour = new Date().getHours();
    const salutation = hour < 5 ? '夜深了' : hour < 12 ? '上午好' : hour < 18 ? '下午好' : '晚上好';
    setText('#dashboardGreeting', `${salutation}，${state.account.username}`);
    setText('#dashboardDesc', validCount
      ? `这是 Meting 服务今天的运行概览。${validCount} 个 Cookie 正在正常提供服务。`
      : '这是 Meting 服务今天的运行概览。目前还没有可用的 Cookie。');

    const tbody = $('#recentLogsBody');
    if (tbody) {
      const recent = state.logs.slice(0, 5);
      tbody.innerHTML = recent.length
        ? recent.map((log) => `
            <tr>
              <td><span class="cell-time">${escapeHtml(formatDateTime(log.timestamp))}</span></td>
              <td><div class="cell-identity"><span class="status-icon">${icon(log.icon || 'list')}</span><span class="cell-title">${escapeHtml(log.action)}</span></div></td>
              <td><span class="cell-muted">${escapeHtml(log.details)}</span></td>
              <td><div class="cell-identity">${avatarHtml(log.username)}<span class="cell-title">${escapeHtml(log.username)}</span></div></td>
            </tr>`).join('')
        : `<tr><td colspan="4" class="empty-cell"><div class="empty-state">${icon('list')}<span>暂无操作记录</span></div></td></tr>`;
    }

    renderServiceStatus();
  };

  const renderServiceStatus = () => {
    const list = $('#serviceStatusList');
    if (!list) return;

    let webhookDetail = '未配置通知地址';
    if (state.webhook.url) {
      try { webhookDetail = `POST ${new URL(state.webhook.url).host}`; }
      catch { webhookDetail = state.webhook.url; }
    }
    const webhookOn = state.webhook.enabled && Boolean(state.webhook.url);

    const badge = (on, onLabel = '运行中', offLabel = '未启用') => on
      ? `<span class="badge badge-success"><span class="badge-dot"></span>${onLabel}</span>`
      : `<span class="badge badge-neutral"><span class="badge-dot"></span>${offLabel}</span>`;

    const rows = [
      {
        iconName: 'globe',
        name: 'API 服务',
        detail: 'http://localhost:5677 · 本地服务',
        badge: badge(true, '运行中'),
      },
      {
        iconName: 'bell',
        name: 'Cookie 监测',
        detail: state.monitor.enabled ? `每 ${state.monitor.interval} 分钟自动检查` : '定时监测已关闭',
        badge: badge(state.monitor.enabled, '运行中', '已暂停'),
      },
      {
        iconName: 'sliders',
        name: 'Webhook 通知',
        detail: state.webhook.enabled ? webhookDetail : '通知已关闭',
        badge: badge(webhookOn, '已启用', '未启用'),
      },
      {
        iconName: 'shield',
        name: '双因素认证',
        detail: state.twoFactorEnabled ? 'TOTP 验证器已绑定' : '登录仅需用户名与密码',
        badge: badge(state.twoFactorEnabled, '已启用', '未启用'),
      },
    ];

    list.innerHTML = rows.map((row) => `
      <div class="status-row">
        <span class="status-icon">${icon(row.iconName)}</span>
        <div class="status-copy">
          <div class="status-name">${row.name}</div>
          <div class="status-detail" title="${escapeHtml(row.detail)}">${escapeHtml(row.detail)}</div>
        </div>
        ${row.badge}
      </div>`).join('');

    setHtml('#serviceStatusFoot', `
      <span>上次检查 ${escapeHtml(relativeTime(state.monitor.lastCheckAt))}</span>
      <span>${formatNumber(state.monitor.checkCount)} 次检查</span>`);
  };

  /* ------------------------------------------------------------------------
     Cookie
     ------------------------------------------------------------------------ */
  const filteredCookies = () => {
    const keyword = state.cookieSearch.trim().toLowerCase();
    return state.cookies.filter((cookie) => {
      if (state.cookieFilter === 'valid' && cookie.valid !== true) return false;
      if (state.cookieFilter === 'invalid' && cookie.valid !== false) return false;
      if (state.cookieFilter === 'unverified' && (cookie.valid === true || cookie.valid === false)) return false;
      if (!keyword) return true;
      const platform = platformInfo(cookie.platform);
      const haystack = `${platform.name} ${platform.short} ${cookie.note} ${cookie.preview} ${cookie.id}`.toLowerCase();
      return haystack.includes(keyword);
    });
  };

  const cookieRow = (cookie) => {
    const platform = platformInfo(cookie.platform);
    const errorHtml = cookie.error ? `<span class="cell-sub">${escapeHtml(cookie.error)}</span>` : '';
    return `
      <tr>
        <td>
          <div class="cell-identity">
            <span class="app-icon ${cookie.platform === 'netease' ? 'platform-netease' : cookie.platform === 'tencent' ? 'platform-tencent' : cookie.platform === 'qishui' ? 'platform-qishui' : cookie.platform === 'kugou' ? 'platform-kugou' : 'platform-unknown'}">${escapeHtml(platform.glyph)}</span>
            <div>
              <div class="cell-title">${escapeHtml(platform.name)}</div>
              <div class="cell-meta">${escapeHtml(cookie.note || '未备注')}</div>
            </div>
          </div>
        </td>
        <td>
          <span class="cookie-preview" title="${escapeHtml(cookie.preview)}">${escapeHtml(cookie.preview)}</span>
          <span class="cell-sub">成功 ${formatNumber(cookie.successCount)} · FM ${formatNumber(cookie.fmCount)} · 失败 ${formatNumber(cookie.urlErrorCount)}</span>
        </td>
        <td>
          <div class="validation-cell">
            ${cookieStatusBadge(cookie)}
            ${vipLineHtml(cookie)}
            ${errorHtml}
          </div>
        </td>
        <td>
          <label class="switch">
            <input type="checkbox" role="switch" aria-label="启用 ${escapeHtml(platform.name)} ${escapeHtml(cookie.note || '')}" data-cookie-toggle="${escapeHtml(cookie.id)}" ${cookie.active ? 'checked' : ''}>
            <span class="switch-track"></span>
          </label>
        </td>
        <td><span class="cell-time">${escapeHtml(formatDateTime(cookie.createdAt))}<small>${escapeHtml(relativeTime(cookie.createdAt))}</small></span></td>
        <td>
          <div class="row-actions">
            <button type="button" class="icon-btn" data-action="verify-cookie" data-id="${escapeHtml(cookie.id)}" title="验证 Cookie" aria-label="验证 ${escapeHtml(platform.name)} Cookie">${icon('check')}</button>
            <button type="button" class="icon-btn ${cookie.fmPriority ? 'is-active' : ''}" data-action="toggle-fm" data-id="${escapeHtml(cookie.id)}" title="${cookie.fmPriority ? '取消 FM 优先' : '设为 FM 优先'}" aria-label="${cookie.fmPriority ? '取消 FM 优先' : '设为 FM 优先'}">${icon('star')}</button>
            ${cookie.platform === 'tencent' ? `<button type="button" class="icon-btn" data-action="refresh-cookie" data-id="${escapeHtml(cookie.id)}" title="刷新凭证" aria-label="刷新 ${escapeHtml(platform.name)} 凭证">${icon('refresh')}</button>` : ''}
            <button type="button" class="icon-btn" data-action="edit-cookie" data-id="${escapeHtml(cookie.id)}" title="编辑" aria-label="编辑 ${escapeHtml(platform.name)} Cookie">${icon('pencil')}</button>
            <button type="button" class="icon-btn is-danger" data-action="delete-cookie" data-id="${escapeHtml(cookie.id)}" title="删除" aria-label="删除 ${escapeHtml(platform.name)} Cookie">${icon('trash')}</button>
          </div>
        </td>
      </tr>`;
  };

  const renderCookies = () => {
    const list = filteredCookies();
    const total = state.cookies.length;
    const pending = state.cookies.filter((cookie) => cookie.pendingTencent).length;

    const banner = $('#tencentBanner');
    if (banner) {
      banner.hidden = pending === 0;
      setText('#tencentBannerDesc', `${pending} 个账号正在等待处理，完成后可恢复自动选用。`);
    }

    setText('#cookieCount', list.length === total
      ? `共 ${total} 个 Cookie`
      : `显示 ${list.length} / ${total} 个 Cookie`);
    syncPressed('[data-cookie-filter]', 'cookieFilter', state.cookieFilter);

    const tbody = $('#cookiesBody');
    if (!tbody) return;
    if (!list.length) {
      const emptyText = total === 0 ? '暂无 Cookie，点击右上角添加' : '没有匹配的 Cookie';
      tbody.innerHTML = `<tr><td colspan="6" class="empty-cell"><div class="empty-state">${icon(total === 0 ? 'cookie' : 'search')}<span>${emptyText}</span></div></td></tr>`;
      return;
    }
    tbody.innerHTML = list.map(cookieRow).join('');
  };

  const openCookieModal = (id = null) => {
    const form = $('#cookieForm');
    if (!form) return;
    form.reset();

    const editing = id ? state.cookies.find((cookie) => cookie.id === id) : null;
    setText('#cookieModalTitle', editing ? '编辑 Cookie' : '添加 Cookie');
    setText('#cookieSubmitBtn', editing ? '保存修改' : '保存并验证');
    $('#cookieId').value = editing ? editing.id : '';
    $('#skipValidation').checked = false;

    if (editing) {
      const radio = form.querySelector(`input[name="cookiePlatform"][value="${editing.platform}"]`);
      if (radio) radio.checked = true;
      $('#cookieData').value = editing.raw || editing.preview || '';
      $('#cookieNote').value = editing.note || '';
      $('#cookieActive').checked = Boolean(editing.active);
    } else {
      $('#cookieActive').checked = true;
    }

    openModal('cookieModal');
  };

  const verifyCookie = async (id, button) => {
    const cookie = state.cookies.find((item) => item.id === id);
    if (!cookie) return;
    const platform = platformInfo(cookie.platform);
    modalButtonBusy(button, true);
    await wait(720);
    modalButtonBusy(button, false);

    if (cookie.id === 'ck_kugou_01' && cookie.valid === false) {
      showToast('验证失败：Cookie 已失效（token 已过期）', 'error');
      return;
    }

    cookie.valid = true;
    cookie.error = '';
    if (cookie.canPlayVip === null) cookie.canPlayVip = true;
    cookie.successCount = Number(cookie.successCount || 0) + 1;
    renderCookies();
    renderDashboard();
    addOperation({ action: '验证 Cookie', details: `${platform.name} · ${cookie.note || '未备注'} 验证通过`, icon: 'check' });
    showToast(`${platform.name} Cookie 验证通过`);
  };

  const toggleFmPriority = (id) => {
    const cookie = state.cookies.find((item) => item.id === id);
    if (!cookie) return;
    const next = !cookie.fmPriority;
    if (next) {
      state.cookies.filter((item) => item.platform === cookie.platform).forEach((item) => { item.fmPriority = false; });
    }
    cookie.fmPriority = next;
    renderCookies();
    addOperation({
      action: next ? '设置 FM 优先' : '取消 FM 优先',
      details: `${platformInfo(cookie.platform).name} · ${cookie.note || '未备注'}`,
      icon: 'star',
    });
    showToast(next ? '已设为 FM 优先' : '已取消 FM 优先');
  };

  const setCookieActive = (id, active) => {
    const cookie = state.cookies.find((item) => item.id === id);
    if (!cookie) return;
    cookie.active = active;
    renderCookies();
    addOperation({
      action: '更新 Cookie',
      details: `${platformInfo(cookie.platform).name} · ${cookie.note || '未备注'} 已${active ? '启用' : '停用'}`,
      icon: 'cookie',
    });
    showToast(active ? 'Cookie 已启用' : 'Cookie 已停用');
  };

  const refreshCookie = async (id, button) => {
    const cookie = state.cookies.find((item) => item.id === id);
    if (!cookie) return;
    modalButtonBusy(button, true);
    await wait(850);
    modalButtonBusy(button, false);
    cookie.createdAt = new Date().toISOString();
    cookie.valid = true;
    cookie.error = '';
    renderCookies();
    renderDashboard();
    addOperation({ action: '刷新 Cookie', details: `QQ 音乐 · ${cookie.note || '未备注'} 凭证已刷新`, icon: 'refresh' });
    showToast('QQ 音乐 Cookie 已刷新');
  };

  const deleteCookie = (id) => {
    const cookie = state.cookies.find((item) => item.id === id);
    if (!cookie) return;
    const platform = platformInfo(cookie.platform);
    confirmAction({
      title: '删除这个 Cookie？',
      message: `${platform.name} · ${cookie.note || '未备注'} 将被永久移除，使用它的接口请求可能马上失败。`,
      confirmLabel: '删除 Cookie',
      onConfirm: () => {
        state.cookies = state.cookies.filter((item) => item.id !== id);
        renderCookies();
        renderDashboard();
        addOperation({ action: '删除 Cookie', details: `删除${platform.name} Cookie「${cookie.note || '未备注'}」`, icon: 'trash' });
        showToast('Cookie 已删除');
      },
    });
  };

  /* ------------------------------------------------------------------------
     扫码登录
     ------------------------------------------------------------------------ */
  const renderQr = () => {
    const config = QR_PLATFORMS[state.qrPlatform] || QR_PLATFORMS.netease;
    const order = ['netease', 'tencent', 'qishui', 'kugou'];
    const seed = (order.indexOf(state.qrPlatform) + 1) * 1000 + state.qrSeed;
    setHtml('#qrImage', qrSvg(seed));
    setText('#qrInstruction', config.instruction);
    setText('#qrStatus', config.waiting);
    setText('#qrHint', config.hint);
    $$('[data-qr-platform]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.qrPlatform === state.qrPlatform));
    });
  };

  const openQrModal = () => {
    state.qrSeed += 1;
    renderQr();
    openModal('qrLoginModal');
  };

  const refreshQr = () => {
    state.qrSeed += 1;
    renderQr();
    setText('#qrStatus', '二维码已刷新，请重新扫码');
  };

  /* ------------------------------------------------------------------------
     QQ 音乐滑块验证
     ------------------------------------------------------------------------ */
  const updateCaptchaUi = (value) => {
    const p = Math.max(0, Math.min(100, Number(value) || 0));
    state.captcha.value = p;
    const wrap = $('#tencentSliderWrap');
    const track = wrap?.querySelector('.slider-track');
    const thumb = wrap?.querySelector('.slider-thumb');
    const piece = $('#captchaPiece');
    if (wrap) wrap.style.setProperty('--p', String(p / 100));
    if (thumb && track) {
      const max = Math.max(0, (track.clientWidth || 0) - 56);
      thumb.style.transform = `translateX(${((max * p) / 100).toFixed(2)}px)`;
    }
    if (piece) piece.style.left = `${(12 + 50 * (p / 100)).toFixed(2)}%`;
  };

  const resetCaptcha = () => {
    state.captcha.done = false;
    const input = $('#tencentSlider');
    const wrap = $('#tencentSliderWrap');
    const status = $('#tencentStatus');
    const label = $('#tencentSliderWrap .slider-label');
    const thumb = $('#tencentSliderWrap .slider-thumb');
    if (input) { input.disabled = false; input.value = '0'; }
    if (wrap) {
      wrap.classList.remove('is-success');
      wrap.classList.remove('is-snapping');
    }
    if (label) label.textContent = '向右拖动滑块完成拼图';
    if (thumb) thumb.innerHTML = icon('chevron-right');
    if (status) {
      status.textContent = '拖动滑块，使拼图与缺口对齐。';
      status.classList.remove('is-success', 'is-error');
    }
    updateCaptchaUi(0);
  };

  const openTencentModal = () => {
    const pending = state.cookies.find((cookie) => cookie.pendingTencent);
    if (!pending) {
      showToast('当前没有待处理的 QQ 音乐验证', 'info');
      return;
    }
    state.tencentId = pending.id;
    setText('#tencentAccountLabel', pending.note || 'QQ 音乐');
    setText('#tencentAccountMeta', `待处理账号 · 记录 ${pending.id}`);
    setText('#tencentStatsFailures', `${formatNumber(pending.urlErrorCount)} 次`);
    setText('#tencentStatsSliders', `${formatNumber(pending.sliderCount)} 次`);
    const cooldown = pending.tencentCooldownUntil && pending.tencentCooldownUntil > Date.now()
      ? `剩余 ${Math.ceil((pending.tencentCooldownUntil - Date.now()) / 60000)} 分钟`
      : '未在冷却';
    setText('#tencentStatsCooldown', cooldown);
    openModal('tencentVerifyModal');
    window.requestAnimationFrame(() => {
      resetCaptcha();
      window.requestAnimationFrame(() => updateCaptchaUi(0));
    });
  };

  const completeTencent = () => {
    if (!state.captcha.done) {
      showToast('请先完成滑块验证', 'error');
      return;
    }
    const pending = state.cookies.find((cookie) => cookie.id === state.tencentId);
    if (!pending) {
      showToast('待处理账号已不存在', 'error');
      return;
    }
    pending.pendingTencent = false;
    pending.valid = true;
    pending.error = '';
    pending.canPlayVip = true;
    pending.sliderCount = Number(pending.sliderCount || 0) + 1;
    state.tencentId = null;
    closeModal('tencentVerifyModal');
    renderCookies();
    renderDashboard();
    addOperation({ action: '完成滑块验证', details: `QQ 音乐 · ${pending.note || '未备注'} 验证完成`, icon: 'shield' });
    showToast('QQ 音乐验证完成，已恢复自动选用');
  };

  /* ------------------------------------------------------------------------
     用户
     ------------------------------------------------------------------------ */
  const renderUsers = () => {
    const tbody = $('#usersBody');
    if (!tbody) return;
    setText('#userCount', `共 ${state.users.length} 位用户`);

    tbody.innerHTML = state.users.length
      ? state.users.map((user) => {
          const isSelf = user.id === state.account.id;
          return `
            <tr>
              <td>
                <div class="cell-identity">
                  ${avatarHtml(user.username)}
                  <div>
                    <div class="cell-title">${escapeHtml(user.username)}</div>
                    <div class="cell-meta">${isSelf ? '当前登录账户' : escapeHtml(user.id)}</div>
                  </div>
                </div>
              </td>
              <td>${user.role === 'admin' ? '<span class="badge badge-info">管理员</span>' : '<span class="badge badge-neutral">普通用户</span>'}</td>
              <td><span class="cell-time">${escapeHtml(formatDateTime(user.createdAt))}<small>${escapeHtml(relativeTime(user.createdAt))}</small></span></td>
              <td>${user.lastLoginAt ? `<span class="cell-time">${escapeHtml(formatDateTime(user.lastLoginAt))}<small>${escapeHtml(relativeTime(user.lastLoginAt))}</small></span>` : '<span class="cell-time">从未登录</span>'}</td>
              <td>
                <div class="row-actions">
                  <button type="button" class="icon-btn" data-action="edit-user" data-id="${escapeHtml(user.id)}" title="编辑用户" aria-label="编辑用户 ${escapeHtml(user.username)}">${icon('pencil')}</button>
                  ${isSelf ? '' : `<button type="button" class="icon-btn is-danger" data-action="delete-user" data-id="${escapeHtml(user.id)}" title="删除用户" aria-label="删除用户 ${escapeHtml(user.username)}">${icon('trash')}</button>`}
                </div>
              </td>
            </tr>`;
        }).join('')
      : `<tr><td colspan="5" class="empty-cell"><div class="empty-state">${icon('users')}<span>暂无用户</span></div></td></tr>`;
  };

  const openUserModal = (id = null) => {
    const form = $('#userForm');
    if (!form) return;
    form.reset();
    const editing = id ? state.users.find((user) => user.id === id) : null;
    setText('#userModalTitle', editing ? '编辑用户' : '添加用户');
    setText('#userSubmitBtn', editing ? '保存修改' : '保存');
    $('#userId').value = editing ? editing.id : '';
    if (editing) {
      $('#userUsername').value = editing.username;
      $('#userRole').value = editing.role;
      $('#userPasswordGroup').hidden = true;
    } else {
      $('#userPasswordGroup').hidden = false;
      $('#userPassword').value = '';
    }
    openModal('userModal');
  };

  const saveUser = (form) => {
    const id = $('#userId').value;
    const username = $('#userUsername').value.trim();
    const role = $('#userRole').value === 'admin' ? 'admin' : 'user';
    const password = $('#userPassword').value;
    if (!username) {
      showToast('请输入用户名', 'error');
      $('#userUsername').focus();
      return;
    }
    if (state.users.some((user) => user.username === username && user.id !== id)) {
      showToast('该用户名已被使用', 'error');
      $('#userUsername').focus();
      return;
    }
    if (!id && password.length < 8) {
      showToast('新用户的密码至少需要 8 位', 'error');
      $('#userPassword').focus();
      return;
    }
    if (id && password && password.length < 8) {
      showToast('新密码至少需要 8 位', 'error');
      $('#userPassword').focus();
      return;
    }

    if (id) {
      const user = state.users.find((item) => item.id === id);
      if (!user) return;
      const oldName = user.username;
      user.username = username;
      user.role = role;
      if (user.id === state.account.id) {
        state.account.username = username;
        state.account.role = role;
      }
      addOperation({ action: '更新用户', details: `将「${oldName}」更新为「${username}」`, icon: 'users' });
      showToast('用户信息已更新');
    } else {
      state.users.push({
        id: `u_${randomString(10)}`,
        username,
        role,
        createdAt: new Date().toISOString(),
        lastLoginAt: null,
      });
      addOperation({ action: '添加用户', details: `添加${role === 'admin' ? '管理员' : '普通用户'}「${username}」`, icon: 'users' });
      showToast('用户已添加');
    }

    closeModal('userModal');
    renderUsers();
    renderSettings();
    renderDashboard();
  };

  const deleteUser = (id) => {
    if (id === state.account.id) {
      showToast('当前登录账户不可删除', 'error');
      return;
    }
    const user = state.users.find((item) => item.id === id);
    if (!user) return;
    confirmAction({
      title: '删除这位用户？',
      message: `用户「${user.username}」将无法再次登录后台。`,
      confirmLabel: '删除用户',
      onConfirm: () => {
        state.users = state.users.filter((item) => item.id !== id);
        renderUsers();
        renderDashboard();
        addOperation({ action: '删除用户', details: `删除用户「${user.username}」`, icon: 'trash' });
        showToast('用户已删除');
      },
    });
  };

  /* ------------------------------------------------------------------------
     API Token
     ------------------------------------------------------------------------ */
  const renderTokens = () => {
    const tbody = $('#tokensBody');
    if (!tbody) return;
    setText('#tokenCount', `共 ${state.tokens.length} 个有效令牌`);
    tbody.innerHTML = state.tokens.length
      ? state.tokens.map((token) => {
          const preview = token.id.length > 12 ? `${token.id.slice(0, 12)}…` : token.id;
          return `
            <tr>
              <td><span class="cell-title">${escapeHtml(token.name)}</span></td>
              <td><span class="token-chip" title="${escapeHtml(token.id)}">${escapeHtml(preview)}</span></td>
              <td><span class="cell-time">${escapeHtml(formatDateTime(token.createdAt))}<small>${escapeHtml(relativeTime(token.createdAt))}</small></span></td>
              <td>${token.lastUsedAt ? `<span class="cell-time">${escapeHtml(formatDateTime(token.lastUsedAt))}<small>${escapeHtml(relativeTime(token.lastUsedAt))}</small></span>` : '<span class="cell-time">从未使用</span>'}</td>
              <td><span class="cell-title">${formatNumber(token.usageCount)}</span></td>
              <td>
                <div class="row-actions">
                  <button type="button" class="icon-btn is-danger" data-action="delete-token" data-id="${escapeHtml(token.id)}" title="删除 Token" aria-label="删除 Token ${escapeHtml(token.name)}">${icon('trash')}</button>
                </div>
              </td>
            </tr>`;
        }).join('')
      : `<tr><td colspan="6" class="empty-cell"><div class="empty-state">${icon('key')}<span>暂无 API Token</span></div></td></tr>`;
  };

  const openTokenModal = () => {
    const form = $('#tokenForm');
    if (form) form.reset();
    openModal('tokenModal');
  };

  const createToken = (form) => {
    const name = $('#tokenName').value.trim();
    if (!name) {
      showToast('请输入 Token 名称', 'error');
      $('#tokenName').focus();
      return;
    }
    const tokenValue = `mtk_${randomString(36)}`;
    const id = `tk_${randomString(16)}`;
    state.tokens.unshift({
      id,
      name,
      token: tokenValue,
      createdAt: new Date().toISOString(),
      lastUsedAt: null,
      usageCount: 0,
    });
    const input = $('#createdToken');
    if (input) input.value = tokenValue;
    closeModal('tokenModal', { restoreFocus: false });
    openModal('tokenShowModal');
    renderTokens();
    addOperation({ action: '创建 API Token', details: `创建了令牌「${name}」`, icon: 'key' });
    showToast('Token 已创建，请立即保存');
  };

  const deleteToken = (id) => {
    const token = state.tokens.find((item) => item.id === id);
    if (!token) return;
    confirmAction({
      title: '删除这个 Token？',
      message: `删除「${token.name}」后，使用该 Token 的应用将无法再访问 API。`,
      confirmLabel: '删除 Token',
      onConfirm: () => {
        state.tokens = state.tokens.filter((item) => item.id !== id);
        renderTokens();
        addOperation({ action: '删除 API Token', details: `删除令牌「${token.name}」`, icon: 'trash' });
        showToast('Token 已删除');
      },
    });
  };

  /* ------------------------------------------------------------------------
     操作日志
     ------------------------------------------------------------------------ */
  const renderLogs = () => {
    const tbody = $('#logsBody');
    if (!tbody) return;
    const keyword = state.logSearch.trim().toLowerCase();
    const list = keyword
      ? state.logs.filter((log) => `${log.action} ${log.details} ${log.username}`.toLowerCase().includes(keyword))
      : state.logs;

    setText('#operationLogCount', keyword
      ? `找到 ${list.length} 条匹配记录`
      : `共 ${formatNumber(state.operationTotal)} 条，显示最近 ${state.logs.length} 条`);

    tbody.innerHTML = list.length
      ? list.map((log) => `
          <tr>
            <td><span class="cell-time">${escapeHtml(formatDateTime(log.timestamp))}</span></td>
            <td><div class="cell-identity"><span class="status-icon">${icon(log.icon || 'list')}</span><span class="cell-title">${escapeHtml(log.action)}</span></div></td>
            <td><span class="cell-muted">${escapeHtml(log.details)}</span></td>
            <td><div class="cell-identity">${avatarHtml(log.username)}<span class="cell-title">${escapeHtml(log.username)}</span></div></td>
          </tr>`).join('')
      : `<tr><td colspan="4" class="empty-cell"><div class="empty-state">${icon('search')}<span>没有匹配的日志</span></div></td></tr>`;
  };

  /* ------------------------------------------------------------------------
     接口日志与详情抽屉
     ------------------------------------------------------------------------ */
  const filteredApiLogs = () => {
    if (state.apiFilter === 'all') return state.apiLogs;
    if (state.apiFilter === 'error') return state.apiLogs.filter((log) => log.level === 'error');
    return state.apiLogs.filter((log) => log.level === 'warning');
  };

  const renderApiLogs = () => {
    const tbody = $('#apiLogsBody');
    if (!tbody) return;
    const list = filteredApiLogs();
    setText('#apiLogCount', list.length === state.apiLogs.length
      ? `共 ${state.apiLogs.length} 条接口日志`
      : `显示 ${list.length} / ${state.apiLogs.length} 条接口日志`);
    syncPressed('[data-api-filter]', 'apiFilter', state.apiFilter);

    tbody.innerHTML = list.length
      ? list.map((log) => {
          const platform = log.platform ? platformInfo(log.platform).name : '—';
          return `
            <tr>
              <td><span class="cell-time">${escapeHtml(formatDateTime(log.timestamp))}</span></td>
              <td>${levelBadge(log.level)}</td>
              <td>
                <div class="request-cell">
                  <div class="request-line">
                    <span class="method method-${escapeHtml(String(log.method).toLowerCase())}">${escapeHtml(log.method)}</span>
                    <span class="request-path" title="${escapeHtml(log.path)}">${escapeHtml(log.path)}</span>
                  </div>
                  ${log.query ? `<div class="request-query" title="${escapeHtml(log.query)}">?${escapeHtml(log.query)}</div>` : ''}
                </div>
              </td>
              <td><span class="status-code ${statusCodeClass(log.status)}">${escapeHtml(log.status)}</span></td>
              <td><span class="duration ${log.durationMs > 800 ? 'is-slow' : ''}">${formatNumber(log.durationMs)} ms</span></td>
              <td>
                <div class="cell-title">${escapeHtml(platform)}</div>
                <div class="cell-meta">${escapeHtml(log.cookieId || '—')}</div>
              </td>
              <td><span class="token-chip">${escapeHtml(log.ip || '—')}</span></td>
              <td>
                <div class="row-actions">
                  <button type="button" class="btn btn-ghost btn-sm" data-action="open-log" data-id="${escapeHtml(log.id)}">详情</button>
                </div>
              </td>
            </tr>`;
        }).join('')
      : `<tr><td colspan="8" class="empty-cell"><div class="empty-state">${icon('globe')}<span>没有匹配的接口日志</span></div></td></tr>`;
  };

  const openLogDrawer = (id) => {
    const log = state.apiLogs.find((item) => item.id === id);
    if (!log) return;
    const platform = log.platform ? platformInfo(log.platform).name : '—';
    const query = log.query ? `?${log.query}` : '';
    const errorNote = log.error
      ? `<div class="inline-note">${icon('warning')}<p>${escapeHtml(log.error)}</p></div>`
      : '';
    const paramsText = prettyJson(log.params || {});
    const responseText = prettyJson(log.response || '');

    setHtml('#logDrawerBody', `
      <div class="log-hero">
        <div class="log-request-line">
          <span class="method method-${escapeHtml(String(log.method).toLowerCase())}">${escapeHtml(log.method)}</span>
          <span class="status-code ${statusCodeClass(log.status)}">${escapeHtml(log.status)}</span>
          ${levelBadge(log.level)}
        </div>
        <div class="log-path">${escapeHtml(log.path)}${escapeHtml(query)}</div>
      </div>
      ${errorNote}
      <div class="log-meta-grid">
        <div class="log-meta"><span>时间</span><strong>${escapeHtml(formatFullDateTime(log.timestamp))}</strong></div>
        <div class="log-meta"><span>耗时</span><strong>${formatNumber(log.durationMs)} ms</strong></div>
        <div class="log-meta"><span>来源 IP</span><strong>${escapeHtml(log.ip || '—')}</strong></div>
        <div class="log-meta"><span>IP 来源</span><strong>${escapeHtml(log.ipSource || '—')}</strong></div>
        <div class="log-meta"><span>平台</span><strong>${escapeHtml(platform)}</strong></div>
        <div class="log-meta"><span>Cookie / 账号</span><strong>${escapeHtml(log.cookieId || '—')}</strong></div>
        <div class="log-meta"><span>错误码</span><strong>${escapeHtml(log.code || '—')}</strong></div>
        <div class="log-meta"><span>User-Agent</span><strong>${escapeHtml(log.userAgent || '—')}</strong></div>
      </div>
      <div class="log-section">
        <div class="log-section-head">
          <span class="log-section-title">请求参数</span>
          <button type="button" class="icon-btn log-copy-btn" data-action="copy-log-block" data-target="drawerParams" title="复制请求参数" aria-label="复制请求参数">${icon('copy')}</button>
        </div>
        <pre class="code-block" id="drawerParams">${escapeHtml(paramsText || '{}')}</pre>
      </div>
      <div class="log-section">
        <div class="log-section-head">
          <span class="log-section-title">响应内容</span>
          <button type="button" class="icon-btn log-copy-btn" data-action="copy-log-block" data-target="drawerResponse" title="复制响应内容" aria-label="复制响应内容">${icon('copy')}</button>
        </div>
        <pre class="code-block" id="drawerResponse">${escapeHtml(responseText || '—')}</pre>
      </div>`);

    openModal('logDrawer');
  };

  /* ------------------------------------------------------------------------
     监测
     ------------------------------------------------------------------------ */
  const monitorTypeInfo = (type, success) => {
    switch (type) {
      case 'check_complete': return { label: '检查完成', className: 'badge-success' };
      case 'check_error': return { label: '检查错误', className: 'badge-error' };
      case 'cookie_invalid': return { label: 'Cookie 失效', className: 'badge-error' };
      case 'cookie_refreshed': return { label: 'Cookie 刷新', className: 'badge-success' };
      case 'vip_lost': return { label: 'VIP 丢失', className: 'badge-warning' };
      case 'vip_unavailable': return { label: '无 VIP', className: 'badge-warning' };
      case 'webhook_sent': return success === false
        ? { label: '通知失败', className: 'badge-error' }
        : { label: '通知发送', className: 'badge-success' };
      case 'webhook_error': return { label: '通知失败', className: 'badge-error' };
      default: return { label: String(type || '记录'), className: 'badge-neutral' };
    }
  };

  const monitorLogDetails = (log) => {
    switch (log.type) {
      case 'check_complete': return `检查了 ${formatNumber(log.totalChecked)} 个 Cookie`;
      case 'cookie_invalid': return `${log.platformName} · ${log.note}：${log.reason}`;
      case 'cookie_refreshed': return `${log.platformName} · ${log.note}：${log.result}`;
      case 'vip_lost':
      case 'vip_unavailable': return `${log.platformName} · ${log.note}：${log.reason}`;
      case 'webhook_sent': return `状态码 ${log.statusCode}`;
      case 'webhook_error':
      case 'check_error': return log.error || '请求失败';
      default: return log.error || '';
    }
  };

  const renderMonitorLogs = () => {
    const tbody = $('#monitorLogsBody');
    if (!tbody) return;
    tbody.innerHTML = state.monitorLogs.length
      ? state.monitorLogs.map((log) => {
          const info = monitorTypeInfo(log.type, log.success);
          return `
            <tr>
              <td><span class="cell-time">${escapeHtml(formatDateTime(log.timestamp))}<small>${escapeHtml(relativeTime(log.timestamp))}</small></span></td>
              <td><span class="badge ${info.className}"><span class="badge-dot"></span>${escapeHtml(info.label)}</span></td>
              <td><span class="cell-muted">${escapeHtml(monitorLogDetails(log))}</span></td>
            </tr>`;
        }).join('')
      : `<tr><td colspan="3" class="empty-cell"><div class="empty-state">${icon('bell')}<span>暂无监测记录</span></div></td></tr>`;
  };

  const renderMonitor = () => {
    const monitor = state.monitor;
    const badge = $('#monitorStateBadge');
    if (badge) {
      badge.className = `badge ${monitor.enabled ? 'badge-success' : 'badge-neutral'}`;
      badge.innerHTML = `<span class="badge-dot"></span>${monitor.enabled ? '运行中' : '已暂停'}`;
    }
    const status = $('#monitorStatus');
    if (status) {
      status.textContent = monitor.enabled ? '运行中' : '已暂停';
      status.className = `metric-value ${monitor.enabled ? 'is-success' : ''}`;
    }
    setText('#monitorStatusMeta', monitor.enabled ? '自动监测已启用' : '自动监测已关闭');
    setText('#monitorInterval', `${monitor.interval} 分钟`);
    setText('#monitorCheckCount', formatNumber(monitor.checkCount));
    setText('#monitorLastCheck', formatDateTime(monitor.lastCheckAt));
    setText('#monitorLastCheckMeta', relativeTime(monitor.lastCheckAt));

    const enabled = $('#monitorEnabled');
    if (enabled) enabled.checked = monitor.enabled;
    const interval = $('#monitorIntervalInput');
    if (interval) interval.value = String(monitor.interval);

    const qishui = $('#qishuiSignerUrl');
    if (qishui) qishui.value = state.qishuiSignerUrl;

    const webhookEnabled = $('#webhookEnabled');
    if (webhookEnabled) webhookEnabled.checked = state.webhook.enabled;
    const webhookUrl = $('#webhookUrl');
    if (webhookUrl) webhookUrl.value = state.webhook.url;
    const webhookContentType = $('#webhookContentType');
    if (webhookContentType) webhookContentType.value = state.webhook.contentType;
    const headers = $('#webhookHeaders');
    if (headers) headers.value = state.webhook.headers;
    const bodyTemplate = $('#webhookBodyTemplate');
    if (bodyTemplate) bodyTemplate.value = state.webhook.bodyTemplate;

    renderMonitorLogs();
  };

  const pushMonitorLog = (log) => {
    monitorLogCounter += 1;
    state.monitorLogs.unshift({ id: `ml_${monitorLogCounter}`, timestamp: new Date().toISOString(), ...log });
    if (state.monitorLogs.length > 50) state.monitorLogs.length = 50;
  };

  const runMonitorCheck = async (button) => {
    if (state.monitor.checking) return;
    state.monitor.checking = true;
    modalButtonBusy(button, true);
    await wait(850);
    state.monitor.checking = false;
    modalButtonBusy(button, false);

    state.monitor.checkCount += 1;
    state.monitor.lastCheckAt = new Date().toISOString();

    const invalid = state.cookies.filter((cookie) => cookie.valid === false);
    invalid.forEach((cookie) => {
      pushMonitorLog({
        type: 'cookie_invalid',
        platformName: platformInfo(cookie.platform).name,
        note: cookie.note || '未备注',
        reason: cookie.error || 'Cookie 已失效',
      });
    });
    pushMonitorLog({ type: 'check_complete', totalChecked: state.cookies.length });

    const valid = state.cookies.filter((cookie) => cookie.valid === true).length;
    const unverified = state.cookies.filter((cookie) => cookie.valid !== true && cookie.valid !== false).length;

    renderMonitor();
    addOperation({
      action: '立即检查 Cookie',
      details: `完成手动检查：${valid} 个有效、${invalid.length} 个失效、${unverified} 个未验证`,
      icon: 'bell',
    });
    showToast(`检查完成：${valid} 个有效，${invalid.length} 个失效`);
  };

  const saveMonitorSettings = () => {
    const enabled = Boolean($('#monitorEnabled')?.checked);
    const raw = $('#monitorIntervalInput')?.value;
    const interval = Number(raw);
    if (!Number.isInteger(interval) || interval < 5 || interval > 1440) {
      showToast('检查间隔需为 5 至 1440 分钟之间的整数', 'error');
      $('#monitorIntervalInput')?.focus();
      return;
    }
    state.monitor.enabled = enabled;
    state.monitor.interval = interval;
    renderMonitor();
    renderDashboard();
    addOperation({
      action: '更新监测设置',
      details: `定时监测已${enabled ? '启用' : '关闭'}，检查间隔 ${interval} 分钟`,
      icon: 'sliders',
    });
    showToast('监测设置已保存');
  };

  const isValidHttpUrl = (value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch { return false; }
  };

  const saveQishuiSigner = () => {
    const input = $('#qishuiSignerUrl');
    const value = input ? input.value.trim() : '';
    if (value && !isValidHttpUrl(value)) {
      showToast('签名接口地址需要是 http 或 https 的完整 URL', 'error');
      input?.focus();
      return;
    }
    state.qishuiSignerUrl = value;
    renderMonitor();
    renderDashboard();
    addOperation({
      action: '更新汽水签名服务',
      details: value ? `签名接口地址更新为 ${value}` : '切换为本地签名模式',
      icon: 'sliders',
    });
    showToast(value ? '签名地址已保存' : '已切换为本地签名模式');
  };

  const saveWebhook = () => {
    const enabled = Boolean($('#webhookEnabled')?.checked);
    const url = $('#webhookUrl')?.value.trim() || '';
    const contentType = $('#webhookContentType')?.value || 'application/json';
    const headersText = $('#webhookHeaders')?.value.trim() || '';
    const bodyTemplateText = $('#webhookBodyTemplate')?.value.trim() || '';

    if (url && !isValidHttpUrl(url)) {
      showToast('Webhook URL 需要是 http 或 https 的完整地址', 'error');
      $('#webhookUrl')?.focus();
      return;
    }
    if (enabled && !url) {
      showToast('启用 Webhook 时需要填写 URL', 'error');
      $('#webhookUrl')?.focus();
      return;
    }
    if (headersText) {
      try {
        const parsed = JSON.parse(headersText);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('object required');
      } catch {
        showToast('自定义 Headers 需要是合法的 JSON 对象', 'error');
        $('#webhookHeaders')?.focus();
        return;
      }
    }
    if (bodyTemplateText) {
      try {
        const parsed = JSON.parse(bodyTemplateText);
        if (!parsed || typeof parsed !== 'object') throw new Error('object required');
      } catch {
        showToast('Body 模板需要是合法的 JSON 对象', 'error');
        $('#webhookBodyTemplate')?.focus();
        return;
      }
    }

    state.webhook = { enabled, url, contentType, headers: headersText, bodyTemplate: bodyTemplateText };
    renderMonitor();
    renderDashboard();
    addOperation({
      action: '更新 Webhook',
      details: `${enabled ? '启用' : '关闭'} Webhook 通知${url ? ` · ${url}` : ''}`,
      icon: 'bell',
    });
    showToast('Webhook 配置已保存');
  };

  const testWebhook = async (button) => {
    if (!state.webhook.enabled || !state.webhook.url) {
      showToast('请先启用 Webhook 并填写 URL', 'error');
      return;
    }
    modalButtonBusy(button, true);
    await wait(750);
    modalButtonBusy(button, false);
    pushMonitorLog({ type: 'webhook_sent', success: true, statusCode: 200 });
    renderMonitorLogs();
    showToast('测试消息已发送');
  };

  /* ------------------------------------------------------------------------
     设置
     ------------------------------------------------------------------------ */
  const renderTwoFactorState = () => {
    const disabled = $('#twoFactorDisabled');
    const enabled = $('#twoFactorEnabled');
    if (disabled) disabled.hidden = state.twoFactorEnabled;
    if (enabled) enabled.hidden = !state.twoFactorEnabled;
  };

  const renderSettings = () => {
    const currentUsername = $('#currentUsernameDisplay');
    if (currentUsername) currentUsername.value = state.account.username;
    const adminPath = $('#adminPathInput');
    if (adminPath) adminPath.value = state.adminPath;
    renderTwoFactorState();
  };

  const saveProfile = () => {
    const input = $('#newUsername');
    const nextName = input ? input.value.trim() : '';
    if (!nextName) {
      showToast('用户名未修改', 'info');
      return;
    }
    if (state.users.some((user) => user.username === nextName && user.id !== state.account.id)) {
      showToast('该用户名已被使用', 'error');
      input?.focus();
      return;
    }
    const oldName = state.account.username;
    const self = state.users.find((user) => user.id === state.account.id);
    if (self) self.username = nextName;
    state.account.username = nextName;
    if (input) input.value = '';
    renderSettings();
    renderUsers();
    renderDashboard();
    addOperation({ action: '修改用户名', details: `用户名由「${oldName}」修改为「${nextName}」`, icon: 'user' });
    showToast('用户名已更新');
  };

  const savePassword = () => {
    const oldPassword = $('#oldPassword')?.value || '';
    const newPassword = $('#newPassword')?.value || '';
    const confirmPassword = $('#confirmPassword')?.value || '';
    if (!oldPassword) {
      showToast('请输入当前密码', 'error');
      $('#oldPassword')?.focus();
      return;
    }
    if (newPassword.length < 8) {
      showToast('新密码至少需要 8 位', 'error');
      $('#newPassword')?.focus();
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('两次输入的新密码不一致', 'error');
      $('#confirmPassword')?.focus();
      return;
    }
    $('#oldPassword').value = '';
    $('#newPassword').value = '';
    $('#confirmPassword').value = '';
    addOperation({ action: '修改密码', details: '更新了当前账户的登录密码', icon: 'lock' });
    showToast('密码已更新（演示）');
  };

  const saveAdminPath = () => {
    const input = $('#adminPathInput');
    let value = input ? input.value.trim() : '';
    value = value.replace(/^\/+|\/+$/g, '');
    if (!value) {
      showToast('管理后台路径不能为空', 'error');
      input?.focus();
      return;
    }
    if (!/^[A-Za-z0-9._~/-]+$/.test(value)) {
      showToast('路径只能包含字母、数字、点、连字符、下划线与斜杠', 'error');
      input?.focus();
      return;
    }
    state.adminPath = value;
    if (input) input.value = value;
    addOperation({ action: '更新安全设置', details: `管理后台路径更新为 ${value}`, icon: 'shield' });
    showToast('管理后台路径已保存，重启服务后生效');
  };

  /* ------------------------------------------------------------------------
     双因素认证
     ------------------------------------------------------------------------ */
  let twofaStep = 1;

  const renderTwofaStep = () => {
    const steps = [$('#twofaStep1'), $('#twofaStep2'), $('#twofaStep3')];
    steps.forEach((step, index) => { if (step) step.hidden = index !== twofaStep - 1; });

    $$('#twofaStepDots span').forEach((dot, index) => {
      dot.classList.toggle('is-active', index === twofaStep - 1);
      dot.classList.toggle('is-done', index < twofaStep - 1);
    });

    const back = $('#twofaBack');
    const next = $('#twofaNext');
    const finish = $('#twofaFinish');
    if (back) back.hidden = twofaStep !== 2;
    if (finish) finish.hidden = twofaStep !== 3;
    if (next) {
      next.hidden = twofaStep === 3;
      next.textContent = twofaStep === 2 ? '完成设置' : '下一步';
    }
  };

  const openTwofaSetup = () => {
    twofaStep = 1;
    const code = $('#twofaCode');
    if (code) code.value = '';
    setHtml('#twofaQr', qrSvg(20261216));
    renderTwofaStep();
    openModal('twoFactorSetupModal');
  };

  const nextTwofaStep = () => {
    if (twofaStep === 1) {
      twofaStep = 2;
      renderTwofaStep();
      window.setTimeout(() => $('#twofaCode')?.focus(), 50);
      return;
    }
    if (twofaStep === 2) {
      const code = $('#twofaCode')?.value.trim() || '';
      if (!/^\d{6}$/.test(code)) {
        showToast('请输入认证器中的 6 位数字验证码', 'error');
        $('#twofaCode')?.focus();
        return;
      }
      if (!state.twoFactorEnabled) {
        state.twoFactorEnabled = true;
        renderTwoFactorState();
        addOperation({ action: '启用双因素认证', details: '已为当前账户启用 TOTP 双因素认证', icon: 'shield' });
      }
      twofaStep = 3;
      renderTwofaStep();
      renderDashboard();
    }
  };

  const backTwofaStep = () => {
    if (twofaStep === 2) {
      twofaStep = 1;
      renderTwofaStep();
    }
  };

  const finishTwofaSetup = () => {
    closeModal('twoFactorSetupModal');
    renderTwoFactorState();
    showToast('双因素认证已启用');
  };

  const disableTwoFactor = () => {
    confirmAction({
      title: '禁用双因素认证？',
      message: '禁用后，登录只需要用户名与密码。你的账户将少一层保护。',
      confirmLabel: '确认禁用',
      onConfirm: () => {
        state.twoFactorEnabled = false;
        renderTwoFactorState();
        renderDashboard();
        addOperation({ action: '禁用双因素认证', details: '关闭了当前账户的 TOTP 双因素认证', icon: 'shield' });
        showToast('双因素认证已禁用');
      },
    });
  };

  /* ------------------------------------------------------------------------
     操作日志写入
     ------------------------------------------------------------------------ */
  const addOperation = ({ action, details, icon: iconName = 'list' }) => {
    logCounter += 1;
    state.logs.unshift({
      id: `log_${logCounter}`,
      timestamp: new Date().toISOString(),
      action,
      details,
      username: state.account.username,
      icon: iconName,
    });
    if (state.logs.length > 12) state.logs.length = 12;
    state.operationTotal += 1;
    renderDashboard();
    if (state.section === 'logs') renderLogs();
  };

  /* ------------------------------------------------------------------------
     导航与侧边栏
     ------------------------------------------------------------------------ */
  const mainArea = $('#mainArea');
  const appShell = $('#appShell');

  const closeSidebar = () => {
    const wasOpen = Boolean(appShell?.classList.contains('sidebar-open'));
    appShell?.classList.remove('sidebar-open');
    if (mainArea) mainArea.inert = false;
    const button = $('.mobile-menu');
    if (button) button.setAttribute('aria-expanded', 'false');
    if (wasOpen && window.innerWidth <= 900 && button) {
      window.setTimeout(() => button.focus({ preventScroll: true }), 20);
    }
  };

  const openSidebar = () => {
    appShell?.classList.add('sidebar-open');
    if (mainArea) mainArea.inert = true;
    const button = $('.mobile-menu');
    if (button) button.setAttribute('aria-expanded', 'true');
    window.setTimeout(() => {
      const active = $('.nav-item[aria-current="page"]') || $('.nav-item');
      if (active) active.focus({ preventScroll: true });
    }, 80);
  };

  const switchSection = (section, { updateHash = true } = {}) => {
    const name = VIEWS[section] ? section : 'dashboard';
    state.section = name;

    $$('.view').forEach((view) => {
      const active = view.dataset.view === name;
      view.hidden = !active;
      view.classList.toggle('is-active', active);
    });

    $$('.nav-item').forEach((item) => {
      if (item.dataset.section === name) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });

    const label = VIEWS[name].label;
    setText('#currentCrumb', label);
    document.title = `${label} · Meting 控制台`;

    if (updateHash) {
      try { history.replaceState(null, '', `#${name}`); } catch { /* file:// 环境可能限制 history */ }
    }

    closeSidebar();
    if (mainArea) mainArea.scrollTop = 0;
  };

  /* ------------------------------------------------------------------------
     登录
     ------------------------------------------------------------------------ */
  let pendingLoginUsername = '';
  const loginView = $('#loginView');
  const loginCard = $('#loginCard');
  const loginTwofaCard = $('#loginTwofaCard');

  const showLogin = () => {
    closeSidebar();
    closeAllModals();
    if (appShell) appShell.hidden = true;
    if (loginView) loginView.hidden = false;
    if (loginCard) loginCard.hidden = false;
    if (loginTwofaCard) loginTwofaCard.hidden = true;
    $('#loginForm')?.reset();
    $('#loginTwofaForm')?.reset();
    pendingLoginUsername = '';
    if (loginView) loginView.scrollTop = 0;
    document.title = '登录 · Meting 控制台';
    window.setTimeout(() => $('#loginUsername')?.focus(), 100);
  };

  const finishLogin = () => {
    const username = pendingLoginUsername || state.account.username;
    const now = new Date().toISOString();
    let user = state.users.find((item) => item.username === username);
    if (user) {
      user.lastLoginAt = now;
      state.account = { id: user.id, username: user.username, role: user.role };
    } else {
      user = {
        id: `u_${randomString(10)}`,
        username,
        role: 'admin',
        createdAt: now,
        lastLoginAt: now,
      };
      state.users.push(user);
      state.account = { id: user.id, username: user.username, role: user.role };
    }

    if (loginView) loginView.hidden = true;
    if (appShell) appShell.hidden = false;
    if (loginCard) loginCard.hidden = false;
    if (loginTwofaCard) loginTwofaCard.hidden = true;
    $('#loginForm')?.reset();
    $('#loginTwofaForm')?.reset();
    pendingLoginUsername = '';

    renderAll();
    switchSection('dashboard', { updateHash: false });
    addOperation({
      action: '登录后台',
      details: user.createdAt === now ? '首次登录并创建管理员账户（演示）' : '从浏览器登录管理后台',
      icon: 'lock',
    });
    $('#mainContent')?.focus({ preventScroll: true });
    showToast(`欢迎回来，${state.account.username}`, 'success');
  };

  const submitLogin = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const username = $('#loginUsername')?.value.trim() || '';
    const password = $('#loginPassword')?.value || '';
    if (!username) {
      showToast('请输入用户名', 'error');
      $('#loginUsername')?.focus();
      return;
    }
    if (!password) {
      showToast('请输入密码', 'error');
      $('#loginPassword')?.focus();
      return;
    }
    if (button && button.disabled) return;
    pendingLoginUsername = username;
    modalButtonBusy(button, true);
    window.setTimeout(() => {
      modalButtonBusy(button, false);
      if (state.twoFactorEnabled) {
        if (loginCard) loginCard.hidden = true;
        if (loginTwofaCard) loginTwofaCard.hidden = false;
        const code = $('#loginTwofaCode');
        if (code) code.value = '';
        window.setTimeout(() => $('#loginTwofaCode')?.focus(), 50);
      } else {
        finishLogin();
      }
    }, 520);
  };

  const submitLoginTwofa = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const code = $('#loginTwofaCode')?.value.trim() || '';
    if (!/^\d{6}$/.test(code)) {
      showToast('请输入 6 位数字验证码', 'error');
      $('#loginTwofaCode')?.focus();
      return;
    }
    if (button && button.disabled) return;
    modalButtonBusy(button, true);
    window.setTimeout(() => {
      modalButtonBusy(button, false);
      finishLogin();
    }, 420);
  };

  const backToLogin = () => {
    if (loginCard) loginCard.hidden = false;
    if (loginTwofaCard) loginTwofaCard.hidden = true;
    window.setTimeout(() => $('#loginUsername')?.focus(), 50);
  };

  /* ------------------------------------------------------------------------
     渲染全部
     ------------------------------------------------------------------------ */
  const renderAll = () => {
    renderDashboard();
    renderCookies();
    renderMonitor();
    renderTokens();
    renderLogs();
    renderApiLogs();
    renderUsers();
    renderSettings();
  };

  /* ------------------------------------------------------------------------
     点击动作分发
     ------------------------------------------------------------------------ */
  const performAction = (action, element, event) => {
    switch (action) {
      case 'logout': showLogin(); return true;
      case 'open-sidebar': openSidebar(); return true;
      case 'close-sidebar': closeSidebar(); return true;
      case 'open-cookie': openCookieModal(null); return true;
      case 'edit-cookie': openCookieModal(element.dataset.id || null); return true;
      case 'delete-cookie': deleteCookie(element.dataset.id); return true;
      case 'verify-cookie': verifyCookie(element.dataset.id, element); return true;
      case 'toggle-fm': toggleFmPriority(element.dataset.id); return true;
      case 'refresh-cookie': refreshCookie(element.dataset.id, element); return true;
      case 'open-qr': openQrModal(); return true;
      case 'refresh-qr': refreshQr(); return true;
      case 'open-tencent': openTencentModal(); return true;
      case 'complete-tencent': completeTencent(); return true;
      case 'open-token': openTokenModal(); return true;
      case 'delete-token': deleteToken(element.dataset.id); return true;
      case 'open-user': openUserModal(null); return true;
      case 'edit-user': openUserModal(element.dataset.id || null); return true;
      case 'delete-user': deleteUser(element.dataset.id); return true;
      case 'enable-2fa': openTwofaSetup(); return true;
      case 'disable-2fa': disableTwoFactor(); return true;
      case 'test-webhook': testWebhook(element); return true;
      case 'check-now': runMonitorCheck(element); return true;
      case 'refresh-api-logs': refreshApiLogs(element); return true;
      case 'open-log': openLogDrawer(element.dataset.id); return true;
      case 'copy-secret': copyText($('#twofaSecret')?.value || ''); return true;
      case 'copy-token': copyText($('#createdToken')?.value || ''); return true;
      case 'copy-log-block': {
        const target = document.getElementById(element.dataset.target || '');
        copyText(target ? target.textContent : '');
        return true;
      }
      default: return false;
    }
  };

  const refreshApiLogs = async (button) => {
    modalButtonBusy(button, true);
    await wait(450);
    modalButtonBusy(button, false);
    renderApiLogs();
    showToast('接口日志已刷新', 'info');
  };

  /* ------------------------------------------------------------------------
     事件绑定
     ------------------------------------------------------------------------ */
  const bindEvents = () => {
    document.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const modal = target.closest('.modal');
      if (modal && target === modal) {
        closeModal(modal.id);
        return;
      }

      const closeButton = target.closest('[data-close]');
      if (closeButton) {
        event.preventDefault();
        const owner = closeButton.closest('.modal');
        if (owner) closeModal(owner.id);
        return;
      }

      const themeButton = target.closest('[data-theme-choice]');
      if (themeButton) {
        applyTheme(themeButton.dataset.themeChoice, true);
        return;
      }

      const sectionButton = target.closest('[data-section]');
      if (sectionButton) {
        switchSection(sectionButton.dataset.section);
        return;
      }

      const qrButton = target.closest('[data-qr-platform]');
      if (qrButton) {
        state.qrPlatform = qrButton.dataset.qrPlatform;
        renderQr();
        return;
      }

      const cookieFilterButton = target.closest('[data-cookie-filter]');
      if (cookieFilterButton) {
        state.cookieFilter = cookieFilterButton.dataset.cookieFilter;
        renderCookies();
        return;
      }

      const apiFilterButton = target.closest('[data-api-filter]');
      if (apiFilterButton) {
        state.apiFilter = apiFilterButton.dataset.apiFilter;
        renderApiLogs();
        return;
      }

      const actionButton = target.closest('[data-action]');
      if (actionButton) {
        const handled = performAction(actionButton.dataset.action, actionButton, event);
        if (handled) event.preventDefault();
      }
    });

    document.addEventListener('change', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      if (target.matches('[data-cookie-toggle]')) {
        setCookieActive(target.dataset.cookieToggle, target.checked);
        return;
      }

      if (target.id === 'tencentSlider') {
        const value = Number(target.value) || 0;
        if (state.captcha.done) return;
        if (value >= 91) {
          state.captcha.done = true;
          const card = $('#tencentVerifyModal .modal-card');
          const wrap = $('#tencentSliderWrap');
          const thumb = wrap?.querySelector('.slider-thumb');
          const label = wrap?.querySelector('.slider-label');
          const status = $('#tencentStatus');
          if (card) {
            card.classList.add('is-snapping');
            window.setTimeout(() => card.classList.remove('is-snapping'), 520);
          }
          updateCaptchaUi(100);
          target.value = '100';
          target.disabled = true;
          wrap?.classList.add('is-success');
          if (thumb) thumb.innerHTML = icon('check');
          if (label) label.textContent = '验证通过';
          if (status) {
            status.textContent = '验证通过，点击「完成并重试」继续。';
            status.classList.remove('is-error');
            status.classList.add('is-success');
          }
        } else {
          const card = $('#tencentVerifyModal .modal-card');
          const status = $('#tencentStatus');
          if (card) {
            card.classList.add('is-snapping');
            window.setTimeout(() => card.classList.remove('is-snapping'), 520);
          }
          updateCaptchaUi(0);
          target.value = '0';
          if (status) {
            status.textContent = '滑块未对齐，请再向右拖动一点。';
            status.classList.remove('is-success');
            status.classList.add('is-error');
          }
        }
      }
    });

    document.addEventListener('input', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      if (target.id === 'cookieSearch') {
        state.cookieSearch = target.value;
        renderCookies();
        return;
      }

      if (target.id === 'operationSearch') {
        state.logSearch = target.value;
        renderLogs();
        return;
      }

      if (target.id === 'tencentSlider') {
        if (state.captcha.done) return;
        const value = Number(target.value) || 0;
        const wrap = $('#tencentSliderWrap');
        const status = $('#tencentStatus');
        const thumb = wrap?.querySelector('.slider-thumb');
        if (wrap) wrap.classList.remove('is-success');
        if (thumb) thumb.innerHTML = icon('chevron-right');
        if (status) {
          status.textContent = '继续向右拖动，使拼图与缺口对齐。';
          status.classList.remove('is-success', 'is-error');
        }
        updateCaptchaUi(value);
        return;
      }

      if (target.matches('.code-input')) {
        const cleaned = target.value.replace(/\D/g, '').slice(0, 6);
        if (target.value !== cleaned) target.value = cleaned;
      }
    });

    const cookieForm = $('#cookieForm');
    cookieForm?.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const id = $('#cookieId').value;
      const raw = $('#cookieData').value.trim();
      const platform = form.querySelector('input[name="cookiePlatform"]:checked')?.value || 'netease';
      const note = $('#cookieNote').value.trim();
      const active = Boolean($('#cookieActive')?.checked);
      const skipValidation = Boolean($('#skipValidation')?.checked);

      if (!raw) {
        showToast('请粘贴 Cookie 数据', 'error');
        $('#cookieData')?.focus();
        return;
      }

      const platformName = platformInfo(platform).name;
      if (id) {
        const cookie = state.cookies.find((item) => item.id === id);
        if (!cookie) return;
        cookie.platform = platform;
        cookie.raw = raw;
        cookie.preview = previewOf(raw);
        cookie.note = note;
        cookie.active = active;
        cookie.error = skipValidation ? cookie.error : '';
        cookie.valid = skipValidation ? cookie.valid : true;
        if (!skipValidation && cookie.canPlayVip === null) cookie.canPlayVip = true;
        if (platform !== 'tencent') cookie.pendingTencent = false;
        addOperation({ action: '更新 Cookie', details: `${platformName} · ${note || '未备注'} 已更新`, icon: 'pencil' });
        showToast('Cookie 已更新');
      } else {
        state.cookies.unshift({
          id: `ck_${platform}_${randomString(8)}`,
          platform,
          note,
          raw,
          preview: previewOf(raw),
          valid: skipValidation ? null : true,
          vip: false,
          svip: false,
          canPlayVip: skipValidation ? null : true,
          active,
          fmPriority: false,
          createdAt: new Date().toISOString(),
          successCount: 0,
          fmCount: 0,
          urlErrorCount: 0,
          sliderCount: 0,
          error: '',
          pendingTencent: false,
        });
        addOperation({ action: '添加 Cookie', details: `添加${platformName} Cookie「${note || '未备注'}」`, icon: 'plus' });
        showToast(skipValidation ? 'Cookie 已保存，尚未验证' : 'Cookie 已添加并验证通过');
      }

      closeModal('cookieModal');
      renderCookies();
      renderDashboard();
    });

    $('#userForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      saveUser(event.currentTarget);
    });

    $('#tokenForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      createToken(event.currentTarget);
    });

    $('#monitorForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      saveMonitorSettings();
    });

    $('#qishuiSignerForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      saveQishuiSigner();
    });

    $('#webhookForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      saveWebhook();
    });

    $('#profileForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      saveProfile();
    });

    $('#passwordForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      savePassword();
    });

    $('#adminPathForm')?.addEventListener('submit', (event) => {
      event.preventDefault();
      saveAdminPath();
    });

    $('#loginForm')?.addEventListener('submit', submitLogin);
    $('#loginTwofaForm')?.addEventListener('submit', submitLoginTwofa);
    $('#loginBack')?.addEventListener('click', backToLogin);

    $('#twofaNext')?.addEventListener('click', nextTwofaStep);
    $('#twofaBack')?.addEventListener('click', backTwofaStep);
    $('#twofaFinish')?.addEventListener('click', finishTwofaSetup);

    $('#confirmBtn')?.addEventListener('click', () => {
      const handler = pendingConfirm;
      pendingConfirm = null;
      closeModal('confirmModal', { restoreFocus: false });
      if (typeof handler === 'function') handler();
    });

    document.addEventListener('keydown', (event) => {
      const modal = getTopModal();
      if (event.key === 'Escape') {
        if (modal) {
          event.preventDefault();
          closeModal(modal.id);
          return;
        }
        if (appShell?.classList.contains('sidebar-open')) {
          closeSidebar();
          return;
        }
      }

      if (event.key === 'Tab' && modal) {
        const focusable = getFocusable(modal);
        if (!focusable.length) {
          event.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (!modal.contains(active)) {
          event.preventDefault();
          first.focus();
        } else if (event.shiftKey && active === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    window.addEventListener('hashchange', () => {
      const name = window.location.hash.replace(/^#/, '');
      if (VIEWS[name] && name !== state.section) switchSection(name, { updateHash: false });
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) closeSidebar();
      if (state.captcha.value > 0 && $('#tencentVerifyModal')?.classList.contains('is-open')) {
        updateCaptchaUi(state.captcha.value);
      }
    });
  };

  /* ------------------------------------------------------------------------
     启动
     ------------------------------------------------------------------------ */
  const init = () => {
    applyTheme(storage.get(THEME_KEY) || 'auto');
    bindEvents();
    renderAll();
    const initial = window.location.hash.replace(/^#/, '');
    switchSection(VIEWS[initial] ? initial : 'dashboard', { updateHash: false });
  };

  init();
})();
