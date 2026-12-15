import React from 'react';
import { ChevronRight, Folder, PanelLeft } from 'lucide-react';
import { useTasks } from '../store/taskStore';
import type { SmartView } from '../types/task';

interface TopBarProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  isElectron: boolean;
}

const SMART_VIEW_TITLES: Record<SmartView, string> = {
  dashboard: 'Dashboard',
  today: 'Today',
  upcoming: 'Upcoming',
  overdue: 'Overdue',
  completed: 'Completed',
};

export function TopBar({
  sidebarOpen,
  onToggleSidebar,
  isElectron,
}: TopBarProps) {
  const {
    activeView,
    activeFolderId,
    setActiveView,
    openFolder,
    getBreadcrumbs,
  } = useTasks();

  const breadcrumbs = activeFolderId ? getBreadcrumbs(activeFolderId) : [];

  const handleGoDashboard = () => {
    openFolder(null);
    setActiveView('dashboard');
  };

  const folderPathLabel =
    activeFolderId && breadcrumbs.length > 0
      ? breadcrumbs.map((b) => b.name || 'Untitled').join(' / ')
      : `workspace / ${SMART_VIEW_TITLES[activeView].toLowerCase()}`;

  return (
    <header
      className={`folio-topbar${isElectron && !sidebarOpen ? ' has-traffic-inset' : ''}`}
    >
      <div className="folio-topbar-left">
        {!sidebarOpen && (
          <button
            type="button"
            className="folio-icon-btn"
            onClick={onToggleSidebar}
            title="Show sidebar"
            aria-label="Show sidebar"
          >
            <PanelLeft size={15.5} strokeWidth={1.85} />
          </button>
        )}

        {activeFolderId && breadcrumbs.length > 0 ? (
          <nav className="folio-breadcrumbs" aria-label="Breadcrumb">
            <button
              type="button"
              className="folio-breadcrumb-btn"
              onClick={handleGoDashboard}
            >
              Dashboard
            </button>

            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <React.Fragment key={crumb.id}>
                  <span className="folio-breadcrumb-sep" aria-hidden="true">
                    <ChevronRight size={12.5} strokeWidth={2} />
                  </span>
                  {isLast ? (
                    <span className="folio-breadcrumb-current" title={crumb.name}>
                      {crumb.icon && <span>{crumb.icon}</span>}
                      <span>{crumb.name || 'Untitled'}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="folio-breadcrumb-btn"
                      onClick={() => openFolder(crumb.id)}
                      title={crumb.name}
                    >
                      {crumb.icon && <span>{crumb.icon}</span>}
                      <span>{crumb.name || 'Untitled'}</span>
                    </button>
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        ) : (
          <span className="folio-breadcrumb-current">
            {SMART_VIEW_TITLES[activeView]}
          </span>
        )}
      </div>

      <div className="folio-topbar-right">
        <div className="folio-path-pill" title={folderPathLabel}>
          <Folder size={12.5} strokeWidth={1.9} />
          <span className="folio-path-pill-text">{folderPathLabel}</span>
        </div>

        <div className="folio-saved-pill" aria-label="Sync status: Saved">
          <span className="folio-sync-dot" aria-hidden="true" />
          <span>Saved</span>
        </div>
      </div>
    </header>
  );
}
