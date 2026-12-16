import { useLocation, useNavigate } from 'react-router-dom';
import { findRouteMeta } from '../../config/platforms';
import { useAppData } from '../../store/AppProvider';
import { useTheme } from '../../theme/ThemeProvider';
import type { ThemePreference } from '../../types';
import { useToast } from '../ui/ToastProvider';
import { Icon } from '../ui/Icon';
import type { IconName } from '../../types';

const THEME_OPTIONS: Array<{ value: ThemePreference; icon: IconName; label: string }> = [
  { value: 'auto', icon: 'auto', label: '跟随系统' },
  { value: 'light', icon: 'sun', label: '浅色外观' },
  { value: 'dark', icon: 'moon', label: '深色外观' },
];

interface TopbarProps {
  onOpenSidebar: () => void;
}

export function Topbar({ onOpenSidebar }: TopbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { dispatch } = useAppData();
  const { preference, setPreference } = useTheme();
  const { showToast } = useToast();
  const meta = findRouteMeta(location.pathname);
  const currentLabel = meta?.label ?? '仪表盘';

  const handleLogout = () => {
    dispatch({ type: 'auth/logout' });
    navigate('/login', { replace: true });
    showToast('已退出登录', 'info');
  };

  return (
    <header className="topbar">
      <button
        type="button"
        className="icon-btn mobile-menu"
        onClick={onOpenSidebar}
        aria-label="打开导航"
        aria-controls="sidebar"
      >
        <Icon name="menu" />
      </button>

      <nav className="breadcrumb" aria-label="面包屑">
        <span className="crumb-root">控制台</span>
        <span className="crumb-sep" aria-hidden="true">
          /
        </span>
        <span className="crumb-current">{currentLabel}</span>
      </nav>

      <div className="topbar-actions">
        <div className="segmented theme-switch" role="group" aria-label="外观">
          {THEME_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className="theme-choice"
              onClick={() => setPreference(option.value)}
              aria-label={option.label}
              title={option.label}
              aria-pressed={preference === option.value}
            >
              <Icon name={option.icon} />
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-secondary btn-sm logout-btn" onClick={handleLogout}>
          <Icon name="logout" />
          <span>退出登录</span>
        </button>
      </div>
    </header>
  );
}
