import type { ReactNode } from 'react';
import type { ApiLogLevel, CookieRecord } from '../../types';

export function Badge({
  tone,
  children,
  dot = true,
}: {
  tone: 'success' | 'error' | 'warning' | 'neutral' | 'info';
  children: ReactNode;
  dot?: boolean;
}) {
  return (
    <span className={`badge badge-${tone}`}>
      {dot && <span className="badge-dot" />}
      {children}
    </span>
  );
}

export function CookieStatusBadge({ cookie }: { cookie: CookieRecord }) {
  if (cookie.valid === true) {
    const suffix = cookie.svip ? ' · SVIP' : cookie.vip ? ' · VIP' : '';
    return <Badge tone="success">有效{suffix}</Badge>;
  }
  if (cookie.valid === false) return <Badge tone="error">失效</Badge>;
  return <Badge tone="warning">未验证</Badge>;
}

export function VipLine({ cookie }: { cookie: CookieRecord }) {
  if (cookie.canPlayVip === true) {
    return (
      <span className="vip-line is-ok">
        <svg className="icon" aria-hidden="true">
          <use href="#i-check" />
        </svg>
        可播放 VIP 音乐
      </span>
    );
  }
  if (cookie.canPlayVip === false) {
    return (
      <span className="vip-line is-no">
        <svg className="icon" aria-hidden="true">
          <use href="#i-x" />
        </svg>
        不可播放 VIP 音乐
      </span>
    );
  }
  return null;
}

const LEVEL_META: Record<ApiLogLevel, { label: string; tone: 'error' | 'warning' | 'neutral' }> = {
  error: { label: '错误', tone: 'error' },
  warning: { label: '警告', tone: 'warning' },
  info: { label: '信息', tone: 'neutral' },
};

export function LevelBadge({ level }: { level: ApiLogLevel }) {
  const meta = LEVEL_META[level] ?? LEVEL_META.info;
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export const statusCodeClass = (status: number): string => {
  if (status >= 500) return 'code-5xx';
  if (status >= 400) return 'code-4xx';
  if (status >= 300) return 'code-3xx';
  return 'code-2xx';
};
