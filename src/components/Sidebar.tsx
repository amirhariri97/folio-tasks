import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Folder,
  LayoutGrid,
  Monitor,
  Moon,
  PanelLeft,
  Plus,
  Search,
  Sun,
  SunMedium,
  X,
} from 'lucide-react';
import { useTasks } from '../store/taskStore';
import type { SmartView, Task, ThemeMode } from '../types/task';

interface SidebarProps {
  onOpenQuickAdd: (parentId?: string | null) => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
  onToggleSidebar: () => void;
  isElectron: boolean;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeDateKey(deadline: string | null): string | null {
  if (!deadline) return null;
  const match = deadline.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) return null;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface TreeNodeProps {
  task: Task;
  depth: number;
  expandedIds: Set<string>;
  onToggleExpand: (id: string) => void;
}

function SidebarTreeNode({
  task,
  depth,
  expandedIds,
  onToggleExpand,
}: TreeNodeProps) {
  const { activeFolderId, openFolder, getChildren, getSubtaskStats } =
    useTasks();

  const children = getChildren(task.id);
  const hasChildren = children.length > 0;
  const isExpanded = expandedIds.has(task.id);
  const isActive = activeFolderId === task.id;
  const stats = getSubtaskStats(task.id);

  const statusDotClass =
    task.completed || task.status === 'done'
      ? 'is-done'
      : task.status === 'in_progress'
        ? 'is-in-progress'
        : task.status === 'todo'
          ? 'is-todo'
          : '';

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        className={`folio-tree-row${isActive ? ' is-active' : ''}`}
        style={{ paddingLeft: `${8 + depth * 14}px` }}
        onClick={() => openFolder(task.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFolder(task.id);
          } else if (e.key === 'ArrowRight' && hasChildren && !isExpanded) {
            e.preventDefault();
            onToggleExpand(task.id);
          } else if (e.key === 'ArrowLeft' && hasChildren && isExpanded) {
            e.preventDefault();
            onToggleExpand(task.id);
          }
        }}
        title={task.name}
      >
        {hasChildren ? (
          <button
            type="button"
            className={`folio-tree-chevron${isExpanded ? ' is-expanded' : ''}`}
            aria-label={isExpanded ? 'Collapse folder' : 'Expand folder'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand(task.id);
            }}
          >
            <ChevronRight size={12.5} strokeWidth={2} />
          </button>
        ) : (
          <span className="folio-tree-spacer" aria-hidden="true" />
        )}

        <span className="folio-tree-leading" aria-hidden="true">
          {task.icon ? (
            <span>{task.icon}</span>
          ) : hasChildren ? (
            <Folder
              size={13.5}
              strokeWidth={1.85}
              style={{
                color: isActive ? 'var(--text-primary)' : 'var(--text-tertiary)',
              }}
            />
          ) : (
            <span className={`folio-tree-dot ${statusDotClass}`} />
          )}
        </span>

        <span
          className={`folio-tree-name${task.completed ? ' is-completed' : ''}`}
        >
          {task.name || 'Untitled'}
        </span>

        {stats.total > 0 && (
          <span className="folio-tree-meta">{stats.total}</span>
        )}
      </div>

      {hasChildren && isExpanded && (
        <div>
          {children.map((child) => (
            <SidebarTreeNode
              key={child.id}
              task={child}
              depth={depth + 1}
              expandedIds={expandedIds}
              onToggleExpand={onToggleExpand}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function Sidebar({
  onOpenQuickAdd,
  searchInputRef,
  onToggleSidebar,
  isElectron,
}: SidebarProps) {
  const {
    tasks,
    activeView,
    activeFolderId,
    searchQuery,
    theme,
    setActiveView,
    openFolder,
    setSearchQuery,
    setTheme,
    getChildren,
  } = useTasks();

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const t of tasks) {
      if (t.parentId === null) {
        initial.add(t.id);
      }
    }
    return initial;
  });

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const counts = useMemo(() => {
    const todayKey = getTodayDateString();
    let active = 0;
    let today = 0;
    let upcoming = 0;
    let overdue = 0;
    let completed = 0;

    for (const task of tasks) {
      if (task.completed) {
        completed += 1;
        continue;
      }
      active += 1;
      const key = normalizeDateKey(task.deadline);
      if (!key) continue;
      if (key === todayKey) {
        today += 1;
      } else if (key < todayKey) {
        overdue += 1;
      } else {
        upcoming += 1;
      }
    }

    return { active, today, upcoming, overdue, completed };
  }, [tasks]);

  const rootTasks = getChildren(null);

  const smartViews: {
    id: SmartView;
    label: string;
    icon: React.ReactNode;
    count: number;
    iconTone?: string;
    countTone?: string;
  }[] = [
    {
      id: 'dashboard',
      label: 'All Tasks Overview',
      icon: <LayoutGrid size={14.5} strokeWidth={1.85} />,
      count: counts.active,
    },
    {
      id: 'today',
      label: 'Today',
      icon: <SunMedium size={14.5} strokeWidth={1.85} />,
      count: counts.today,
      iconTone: counts.today > 0 ? 'is-warning' : undefined,
      countTone: counts.today > 0 ? 'is-warning' : undefined,
    },
    {
      id: 'upcoming',
      label: 'Upcoming',
      icon: <Calendar size={14.5} strokeWidth={1.85} />,
      count: counts.upcoming,
    },
    {
      id: 'overdue',
      label: 'Overdue',
      icon: <AlertCircle size={14.5} strokeWidth={1.85} />,
      count: counts.overdue,
      iconTone: counts.overdue > 0 ? 'is-danger' : undefined,
      countTone: counts.overdue > 0 ? 'is-danger' : undefined,
    },
    {
      id: 'completed',
      label: 'Completed',
      icon: <CheckCircle2 size={14.5} strokeWidth={1.85} />,
      count: counts.completed,
      iconTone: counts.completed > 0 ? 'is-success' : undefined,
    },
  ];

  const themeOptions: { mode: ThemeMode; label: string; icon: React.ReactNode }[] =
    [
      { mode: 'light', label: 'Light', icon: <Sun size={11.5} strokeWidth={2} /> },
      { mode: 'dark', label: 'Dark', icon: <Moon size={11.5} strokeWidth={2} /> },
      {
        mode: 'system',
        label: 'Auto',
        icon: <Monitor size={11.5} strokeWidth={2} />,
      },
    ];

  const handleSelectSmartView = (view: SmartView) => {
    openFolder(null);
    setActiveView(view);
  };

  return (
    <aside className="folio-sidebar" aria-label="Workspace navigation">
      {isElectron && <div className="folio-sidebar-traffic-spacer" />}

      <div className="folio-sidebar-header">
        <div className="folio-brand">
          <span className="folio-brand-mark" aria-hidden="true">
            F
          </span>
          <div className="folio-brand-text">
            <span className="folio-brand-title">Folio</span>
            <span className="folio-brand-sync">
              <span className="folio-sync-dot" aria-hidden="true" />
              Local Synced
            </span>
          </div>
        </div>

        <button
          type="button"
          className="folio-icon-btn"
          onClick={onToggleSidebar}
          title="Hide sidebar"
          aria-label="Hide sidebar"
        >
          <PanelLeft size={15} strokeWidth={1.85} />
        </button>
      </div>

      <div className="folio-sidebar-search">
        <div className="folio-search-wrap">
          <span className="folio-search-icon" aria-hidden="true">
            <Search size={13.5} strokeWidth={2} />
          </span>
          <input
            ref={searchInputRef}
            type="text"
            className="folio-search-input"
            value={searchQuery}
            onChange={(e) => {
              const next = e.target.value;
              setSearchQuery(next);
              if (next.trim() && activeFolderId) {
                openFolder(null);
              }
            }}
            placeholder="Search & Commands"
            aria-label="Search tasks"
          />
          {searchQuery ? (
            <button
              type="button"
              className="folio-search-clear"
              onClick={() => {
                setSearchQuery('');
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
            >
              <X size={12} strokeWidth={2.2} />
            </button>
          ) : (
            <kbd className="folio-kbd" aria-hidden="true">
              ⌘K
            </kbd>
          )}
        </div>
      </div>

      <div className="folio-sidebar-scroll">
        <nav className="folio-sidebar-section" aria-label="Workspace views">
          <div className="folio-sidebar-section-header">
            <span>Workspace Views</span>
          </div>
          {smartViews.map((item) => {
            const isSelected = activeFolderId === null && activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`folio-nav-item${isSelected ? ' is-active' : ''}`}
                onClick={() => handleSelectSmartView(item.id)}
              >
                <span
                  className={`folio-nav-icon${
                    !isSelected && item.iconTone ? ` ${item.iconTone}` : ''
                  }`}
                >
                  {item.icon}
                </span>
                <span className="folio-nav-label">{item.label}</span>
                {item.count > 0 && (
                  <span
                    className={`folio-nav-count${
                      item.countTone ? ` ${item.countTone}` : ''
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <section className="folio-sidebar-section" aria-label="Task folders">
          <div className="folio-sidebar-section-header">
            <span>Task Folders</span>
            <button
              type="button"
              className="folio-sidebar-section-action"
              onClick={() => onOpenQuickAdd(null)}
              title="New folder task"
              aria-label="New folder task"
            >
              <Plus size={13} strokeWidth={2.2} />
            </button>
          </div>

          {rootTasks.length === 0 ? (
            <div className="folio-tree-empty">No task folders yet</div>
          ) : (
            <div>
              {rootTasks.map((task) => (
                <SidebarTreeNode
                  key={task.id}
                  task={task}
                  depth={0}
                  expandedIds={expandedIds}
                  onToggleExpand={toggleExpand}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="folio-sidebar-footer">
        <button
          type="button"
          className="folio-sidebar-new-btn"
          onClick={() => onOpenQuickAdd(activeFolderId)}
        >
          <Plus size={13.5} strokeWidth={2.3} />
          <span>New Task</span>
        </button>

        <div
          className="folio-theme-switcher"
          role="radiogroup"
          aria-label="Appearance"
        >
          {themeOptions.map((opt) => (
            <button
              key={opt.mode}
              type="button"
              role="radio"
              aria-checked={theme === opt.mode}
              className={`folio-theme-btn${theme === opt.mode ? ' is-active' : ''}`}
              onClick={() => setTheme(opt.mode)}
              title={`Theme: ${opt.label}`}
            >
              {opt.icon}
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
