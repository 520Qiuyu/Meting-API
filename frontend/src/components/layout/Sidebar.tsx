import { NavLink } from 'react-router-dom';
import { ROUTE_GROUPS } from '../../config/platforms';
import { BrandMark, Icon } from '../ui/Icon';

interface SidebarProps {
  onNavigate: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  return (
    <aside className="sidebar" id="sidebar" aria-label="侧边栏">
      <div className="brand">
        <BrandMark />
        <span className="brand-copy">
          <span className="brand-name">Meting</span>
          <span className="brand-sub">音乐接口控制台</span>
        </span>
      </div>

      <nav className="nav" aria-label="控制台导航">
        {ROUTE_GROUPS.map((group) => (
          <div className="nav-group" key={group.label}>
            <p className="nav-label">{group.label}</p>
            {group.items.map((route) => (
              <NavLink key={route.path} to={route.path} className="nav-item" onClick={onNavigate}>
                <Icon name={route.icon} />
                <span>{route.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-foot">
        <div className="connection">
          <span className="pulse-dot" aria-hidden="true" />
          <span>本地服务运行中</span>
          <span className="connection-port">:5677</span>
        </div>
        <p className="prototype-note">Meting Console · 管理后台</p>
      </div>
    </aside>
  );
}
