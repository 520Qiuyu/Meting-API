import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { findRouteMeta } from '../../config/platforms';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function ConsoleLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const meta = findRouteMeta(location.pathname);

  useEffect(() => {
    setSidebarOpen(false);
    if (mainRef.current) mainRef.current.scrollTop = 0;
    document.title = `${meta?.label ?? '仪表盘'} · Meting 控制台`;
  }, [location.pathname, meta?.label]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 900) setSidebarOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && sidebarOpen && !document.body.classList.contains('modal-open')) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sidebarOpen]);

  return (
    <div className={`app-shell${sidebarOpen ? ' sidebar-open' : ''}`} id="appShell">
      <a className="skip-link" href="#mainContent">
        跳到主要内容
      </a>
      <div
        className="sidebar-scrim"
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />
      <Sidebar onNavigate={() => setSidebarOpen(false)} />
      <div
        className="main-area"
        id="mainArea"
        ref={mainRef}
        inert={sidebarOpen ? true : undefined}
      >
        <Topbar onOpenSidebar={() => setSidebarOpen(true)} />
        <main className="content" id="mainContent" tabIndex={-1}>
          <div className="view is-active" key={location.pathname}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
