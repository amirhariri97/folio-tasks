import { useCallback, useEffect, useRef, useState } from 'react';
import { TaskProvider, useTasks } from './store/taskStore';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { QuickAddModal } from './components/QuickAddModal';
import { DashboardView } from './components/DashboardView';
import { TaskFolderView } from './components/TaskFolderView';

function detectElectron(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.folioAPI?.isElectron) return true;
  return (
    typeof navigator !== 'undefined' &&
    navigator.userAgent.toLowerCase().includes('electron')
  );
}

function FolioShell() {
  const { activeFolderId, theme } = useTasks();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddParentId, setQuickAddParentId] = useState<string | null>(null);
  const [isElectron] = useState<boolean>(() => detectElectron());

  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleOpenQuickAdd = useCallback(
    (parentId?: string | null) => {
      setQuickAddParentId(
        parentId === undefined ? activeFolderId : parentId
      );
      setQuickAddOpen(true);
    },
    [activeFolderId]
  );

  const handleCloseQuickAdd = useCallback(() => {
    setQuickAddOpen(false);
  }, []);

  // Apply Light / Dark / System theme to documentElement
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const resolved =
        theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
      root.setAttribute('data-theme', resolved);
    };

    applyTheme();

    if (theme === 'system') {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
    return undefined;
  }, [theme]);

  // Global keyboard shortcuts: Cmd/Ctrl+N, Cmd/Ctrl+K, Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;

      if (e.key === 'Escape' && quickAddOpen) {
        e.preventDefault();
        setQuickAddOpen(false);
        return;
      }

      if (isMod && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleOpenQuickAdd(activeFolderId);
        return;
      }

      if (isMod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!sidebarOpen) {
          setSidebarOpen(true);
          requestAnimationFrame(() => {
            searchInputRef.current?.focus();
            searchInputRef.current?.select();
          });
        } else {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickAddOpen, activeFolderId, sidebarOpen, handleOpenQuickAdd]);

  // Optional native Electron menu trigger for File -> New Task
  useEffect(() => {
    const cleanup = window.folioAPI?.onNewTask?.(() => {
      handleOpenQuickAdd(activeFolderId);
    });
    return () => {
      if (typeof cleanup === 'function') cleanup();
    };
  }, [activeFolderId, handleOpenQuickAdd]);

  return (
    <div className={`folio-shell${isElectron ? ' is-electron' : ''}`}>
      {sidebarOpen && (
        <Sidebar
          onOpenQuickAdd={handleOpenQuickAdd}
          searchInputRef={searchInputRef}
          onToggleSidebar={() => setSidebarOpen(false)}
          isElectron={isElectron}
        />
      )}

      <div className="folio-main">
        <TopBar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          isElectron={isElectron}
        />

        <main className="folio-canvas">
          {activeFolderId ? (
            <TaskFolderView
              taskId={activeFolderId}
              onOpenQuickAdd={handleOpenQuickAdd}
            />
          ) : (
            <DashboardView onOpenQuickAdd={handleOpenQuickAdd} />
          )}
        </main>
      </div>

      <QuickAddModal
        isOpen={quickAddOpen}
        defaultParentId={quickAddParentId}
        onClose={handleCloseQuickAdd}
      />
    </div>
  );
}

export default function App() {
  return (
    <TaskProvider>
      <FolioShell />
    </TaskProvider>
  );
}
