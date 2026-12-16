import type { IconName } from '../../types';

interface IconProps {
  name: IconName;
  className?: string;
}

export function Icon({ name, className = '' }: IconProps) {
  return (
    <svg className={`icon${className ? ` ${className}` : ''}`} aria-hidden="true" focusable="false">
      <use href={`#i-${name}`} />
    </svg>
  );
}

export function IconSprite() {
  return (
    <svg className="icon-sprite" aria-hidden="true" focusable="false">
      <symbol id="i-dashboard" viewBox="0 0 24 24">
        <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
      </symbol>
      <symbol id="i-cookie" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="8.8" cy="9.2" r="1" fill="currentColor" stroke="none" />
        <circle cx="14.2" cy="8.3" r=".8" fill="currentColor" stroke="none" />
        <circle cx="15.6" cy="13.2" r="1.1" fill="currentColor" stroke="none" />
        <circle cx="10.4" cy="14.7" r=".9" fill="currentColor" stroke="none" />
        <circle cx="12.7" cy="11.4" r=".7" fill="currentColor" stroke="none" />
      </symbol>
      <symbol id="i-bell" viewBox="0 0 24 24">
        <path d="M18 8.4a6 6 0 0 0-12 0c0 6.6-2.8 6.6-2.8 8.6h17.6c0-2-2.8-2-2.8-8.6Z" />
        <path d="M9.8 20.2a2.4 2.4 0 0 0 4.4 0" />
      </symbol>
      <symbol id="i-key" viewBox="0 0 24 24">
        <circle cx="7.2" cy="15.8" r="3.8" />
        <path d="M10 13 19.5 3.5M15.2 7.8l2.8 2.8M12.6 10.4l2 2" />
      </symbol>
      <symbol id="i-users" viewBox="0 0 24 24">
        <circle cx="9" cy="8" r="3.2" />
        <path d="M2.8 20a6.2 6.2 0 0 1 12.4 0" />
        <path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 14.2a5.5 5.5 0 0 1 3.7 5.8" />
      </symbol>
      <symbol id="i-list" viewBox="0 0 24 24">
        <path d="M8.5 7h11M8.5 12h11M8.5 17h11" />
        <circle cx="4.4" cy="7" r="1" fill="currentColor" stroke="none" />
        <circle cx="4.4" cy="12" r="1" fill="currentColor" stroke="none" />
        <circle cx="4.4" cy="17" r="1" fill="currentColor" stroke="none" />
      </symbol>
      <symbol id="i-globe" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8.8" />
        <path d="M3.2 12h17.6" />
        <path d="M12 3.2c2.5 2.4 3.8 5.4 3.8 8.8s-1.3 6.4-3.8 8.8c-2.5-2.4-3.8-5.4-3.8-8.8S9.5 5.6 12 3.2Z" />
      </symbol>
      <symbol id="i-sliders" viewBox="0 0 24 24">
        <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
        <circle cx="16" cy="7" r="2" />
        <circle cx="8" cy="17" r="2" />
      </symbol>
      <symbol id="i-sun" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4" />
      </symbol>
      <symbol id="i-moon" viewBox="0 0 24 24">
        <path d="M20 14.6A8.5 8.5 0 0 1 9.4 4 7.1 7.1 0 0 0 20 14.6Z" />
      </symbol>
      <symbol id="i-auto" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none" />
      </symbol>
      <symbol id="i-menu" viewBox="0 0 24 24">
        <path d="M4 7h16M4 12h16M4 17h16" />
      </symbol>
      <symbol id="i-plus" viewBox="0 0 24 24">
        <path d="M12 5v14M5 12h14" />
      </symbol>
      <symbol id="i-search" viewBox="0 0 24 24">
        <circle cx="10.8" cy="10.8" r="6.2" />
        <path d="m15.5 15.5 4.2 4.2" />
      </symbol>
      <symbol id="i-qr" viewBox="0 0 24 24">
        <rect x="4" y="4" width="6" height="6" rx="1.4" />
        <rect x="14" y="4" width="6" height="6" rx="1.4" />
        <rect x="4" y="14" width="6" height="6" rx="1.4" />
        <path
          d="M14 14h2.2v2.2H14zM17.8 14H20v2.2h-2.2zM14 17.8h2.2V20H14zM17.8 17.8H20V20h-2.2z"
          fill="currentColor"
          stroke="none"
        />
      </symbol>
      <symbol id="i-refresh" viewBox="0 0 24 24">
        <path d="M20 11a8 8 0 0 0-14.6-3.6L4 9" />
        <path d="M4 4v5h5" />
        <path d="M4 13a8 8 0 0 0 14.6 3.6L20 15" />
        <path d="M20 20v-5h-5" />
      </symbol>
      <symbol id="i-check" viewBox="0 0 24 24">
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </symbol>
      <symbol id="i-warning" viewBox="0 0 24 24">
        <path d="M12 3.5 2.8 20h18.4L12 3.5Z" />
        <path d="M12 9.5v4.5M12 17v.2" />
      </symbol>
      <symbol id="i-copy" viewBox="0 0 24 24">
        <rect x="9" y="9" width="11" height="11" rx="2.5" />
        <path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15" />
      </symbol>
      <symbol id="i-trash" viewBox="0 0 24 24">
        <path d="M4 7h16M9 7V5.2A1.2 1.2 0 0 1 10.2 4h3.6A1.2 1.2 0 0 1 15 5.2V7M6.5 7l.8 12.2A2 2 0 0 0 9.3 21h5.4a2 2 0 0 0 2-1.8L17.5 7M10 11v6M14 11v6" />
      </symbol>
      <symbol id="i-pencil" viewBox="0 0 24 24">
        <path d="M4 20h4L18.2 9.8a2.2 2.2 0 0 0 0-3.1l-.9-.9a2.2 2.2 0 0 0-3.1 0L4 16v4Z" />
        <path d="m13.2 7.8 3 3" />
      </symbol>
      <symbol id="i-star" viewBox="0 0 24 24">
        <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8L12 3.5Z" />
      </symbol>
      <symbol id="i-chevron-down" viewBox="0 0 24 24">
        <path d="m6 9 6 6 6-6" />
      </symbol>
      <symbol id="i-chevron-right" viewBox="0 0 24 24">
        <path d="m9 6 6 6-6 6" />
      </symbol>
      <symbol id="i-shield" viewBox="0 0 24 24">
        <path d="M12 3.2 5 6v5.2c0 4.2 2.8 7.6 7 9.6 4.2-2 7-5.4 7-9.6V6l-7-2.8Z" />
        <path d="m9 12 2.2 2.2L15.2 10" />
      </symbol>
      <symbol id="i-lock" viewBox="0 0 24 24">
        <rect x="5" y="10" width="14" height="10.5" rx="3" />
        <path d="M8 10V7.8a4 4 0 0 1 8 0V10" />
        <circle cx="12" cy="15" r="1.2" fill="currentColor" stroke="none" />
      </symbol>
      <symbol id="i-logout" viewBox="0 0 24 24">
        <path d="M10 4H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h3" />
        <path d="m14 8 4 4-4 4M18 12H9" />
      </symbol>
      <symbol id="i-clock" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8.6" />
        <path d="M12 7.2V12l3.2 2" />
      </symbol>
      <symbol id="i-info" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8.6" />
        <path d="M12 10.8V16M12 8v.2" />
      </symbol>
      <symbol id="i-x" viewBox="0 0 24 24">
        <path d="m6 6 12 12M18 6 6 18" />
      </symbol>
      <symbol id="i-arrow-right" viewBox="0 0 24 24">
        <path d="M4.5 12h15M13.5 6l6 6-6 6" />
      </symbol>
      <symbol id="i-user" viewBox="0 0 24 24">
        <circle cx="12" cy="8" r="3.5" />
        <path d="M4.8 20.2a7.2 7.2 0 0 1 14.4 0" />
      </symbol>
    </svg>
  );
}

export function BrandMark({ large = false }: { large?: boolean }) {
  return (
    <span className={`brand-mark${large ? ' brand-mark-lg' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path
          d="M9.5 18.2V7l9-1.8v10.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <ellipse cx="6.8" cy="18.2" rx="2.9" ry="2.2" fill="currentColor" />
        <ellipse cx="15.8" cy="15.6" rx="2.9" ry="2.2" fill="currentColor" />
      </svg>
    </span>
  );
}
