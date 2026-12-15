import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Clock,
  FileText,
  Folder,
  Inbox,
  Kanban,
  Layers,
  Plus,
  Search,
  Table2,
  X,
} from 'lucide-react';
import type { SmartView, Task, TaskPriority, TaskStatus } from '../types/task';
import { useTasks } from '../store/taskStore';
import {
  formatDeadline,
  formatTodayHeader,
  getGreeting,
  isOverdue,
  isToday,
  isUpcoming,
  parseDeadlineDate,
} from '../utils/dateUtils';
import { TaskRow } from './TaskRow';
import './views.css';

interface DashboardViewProps {
  onOpenQuickAdd: (parentId?: string | null) => void;
}

export const KANBAN_COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'backlog', label: 'Backlog' },
  { status: 'todo', label: 'To Do' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'done', label: 'Done' },
];

const PRIORITY_LABELS: Record<Exclude<TaskPriority, 'none'>, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const SMART_VIEW_META: Record<
  Exclude<SmartView, 'dashboard'>,
  { title: string; subtitle: string; emptyTitle: string; emptySubtitle: string }
> = {
  today: {
    title: 'Today',
    subtitle: 'Tasks scheduled for today across all folders.',
    emptyTitle: 'Nothing due today',
    emptySubtitle: 'Enjoy a calm schedule, or add a task with today’s deadline.',
  },
  upcoming: {
    title: 'Upcoming',
    subtitle: 'Scheduled tasks with upcoming deadlines.',
    emptyTitle: 'No upcoming deadlines',
    emptySubtitle: 'Tasks with future deadlines will appear here automatically.',
  },
  overdue: {
    title: 'Overdue',
    subtitle: 'Incomplete tasks whose deadlines have passed.',
    emptyTitle: 'All caught up',
    emptySubtitle: 'You have no overdue tasks right now.',
  },
  completed: {
    title: 'Completed',
    subtitle: 'Finished tasks archived for reference.',
    emptyTitle: 'No completed tasks yet',
    emptySubtitle: 'Tasks you mark as done will appear here.',
  },
};

function compareByDeadline(a: Task, b: Task): number {
  const dateA = parseDeadlineDate(a.deadline)?.getTime() ?? Number.POSITIVE_INFINITY;
  const dateB = parseDeadlineDate(b.deadline)?.getTime() ?? Number.POSITIVE_INFINITY;
  if (dateA !== dateB) return dateA - dateB;
  return a.order - b.order;
}

export interface KanbanBoardProps {
  tasks: Task[];
  parentId: string | null;
}

export function KanbanBoard({ tasks, parentId }: KanbanBoardProps) {
  const { openFolder, addTask, updateTask, getSubtaskStats } = useTasks();

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);
  const [composerStatus, setComposerStatus] = useState<TaskStatus | null>(null);
  const [composerName, setComposerName] = useState('');
  const [composerDeadline, setComposerDeadline] = useState('');

  const grouped = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      backlog: [],
      todo: [],
      in_progress: [],
      done: [],
    };
    for (const t of tasks) {
      const st: TaskStatus = t.status ?? (t.completed ? 'done' : 'todo');
      map[st].push(t);
    }
    return map;
  }, [tasks]);

  const handleOpenComposer = (status: TaskStatus) => {
    setComposerStatus(status);
    setComposerName('');
    setComposerDeadline('');
  };

  const handleComposerSubmit = (e: React.FormEvent, status: TaskStatus) => {
    e.preventDefault();
    const name = composerName.trim();
    if (!name) return;
    addTask({
      name,
      parentId,
      deadline: composerDeadline || null,
      status,
    });
    setComposerName('');
    setComposerDeadline('');
    setComposerStatus(null);
  };

  const handleDropOnColumn = (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    if (taskId) {
      updateTask(taskId, { status: targetStatus });
    }
    setDraggedTaskId(null);
    setDragOverStatus(null);
  };

  return (
    <div className="folio-board-wrap">
      <div className="folio-board-columns">
        {KANBAN_COLUMNS.map((col) => {
          const colTasks = grouped[col.status];
          const isOver = dragOverStatus === col.status;

          return (
            <div
              key={col.status}
              className={`folio-kanban-col${isOver ? ' is-drag-over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverStatus !== col.status) {
                  setDragOverStatus(col.status);
                }
              }}
              onDragLeave={() => {
                if (dragOverStatus === col.status) {
                  setDragOverStatus(null);
                }
              }}
              onDrop={(e) => handleDropOnColumn(e, col.status)}
            >
              <div className="folio-kanban-col-header">
                <div className="folio-kanban-col-title-wrap">
                  <span className={`folio-status-dot status-${col.status}`} />
                  <span className="folio-kanban-col-title">{col.label}</span>
                  <span className="folio-kanban-col-count">{colTasks.length}</span>
                </div>
                <button
                  type="button"
                  className="folio-col-plus-btn"
                  onClick={() => handleOpenComposer(col.status)}
                  title={`Add task to ${col.label}`}
                  aria-label={`Add task to ${col.label}`}
                >
                  <Plus size={14} />
                </button>
              </div>

              <div className="folio-kanban-cards">
                {colTasks.map((task) => {
                  const stats = getSubtaskStats(task.id);
                  const deadline = formatDeadline(task.deadline);
                  const subPct =
                    stats.total > 0
                      ? Math.round((stats.completed / stats.total) * 100)
                      : 0;
                  const status: TaskStatus =
                    task.status ?? (task.completed ? 'done' : 'todo');
                  const hasNotes = task.notes.trim().length > 0;

                  return (
                    <div
                      key={task.id}
                      className={`folio-kcard${status === 'done' ? ' is-done' : ''}`}
                      draggable
                      onDragStart={(e) => {
                        setDraggedTaskId(task.id);
                        e.dataTransfer.setData('text/plain', task.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggedTaskId(null);
                        setDragOverStatus(null);
                      }}
                      role="button"
                      tabIndex={0}
                      onClick={() => openFolder(task.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openFolder(task.id);
                        }
                      }}
                    >
                      {/* Top Row: Deadline / Folder chip + Priority pill */}
                      <div className="folio-kcard-top">
                        {deadline.status !== 'none' ? (
                          <span
                            className={`folio-deadline-pill status-${deadline.status}${
                              task.completed ? ' is-completed' : ''
                            }`}
                          >
                            <Calendar size={11} />
                            <span>{deadline.label}</span>
                          </span>
                        ) : (
                          <span className="folio-kcard-id-chip">
                            {task.icon ? (
                              <span>{task.icon}</span>
                            ) : (
                              <Folder size={12} />
                            )}
                            <span>Folder</span>
                          </span>
                        )}

                        {task.priority !== 'none' && (
                          <span
                            className={`folio-priority-badge priority-${task.priority}`}
                          >
                            <span
                              className={`folio-priority-dot priority-${task.priority}`}
                            />
                            <span>{PRIORITY_LABELS[task.priority]}</span>
                          </span>
                        )}
                      </div>

                      {/* Title */}
                      <h3 className="folio-kcard-title">
                        {task.icon && deadline.status !== 'none' ? `${task.icon} ` : ''}
                        {task.name}
                      </h3>

                      {/* Tags */}
                      {task.tags.length > 0 && (
                        <div className="folio-kcard-tags">
                          {task.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="folio-kcard-tag">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Subtasks progress bar */}
                      {stats.total > 0 && (
                        <div className="folio-kcard-subtasks">
                          <div className="folio-kcard-subtasks-row">
                            <span className="folio-kcard-subtasks-label">
                              <CheckSquare size={12} />
                              <span>Subtasks</span>
                            </span>
                            <span>
                              {stats.completed}/{stats.total}
                            </span>
                          </div>
                          <div className="folio-progress-track">
                            <div
                              className="folio-progress-fill"
                              style={{ width: `${subPct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Footer: Status mover + Notes / Open indicator */}
                      <div className="folio-kcard-footer">
                        <select
                          className="folio-status-select"
                          value={status}
                          aria-label={`Change status for ${task.name}`}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            e.stopPropagation();
                            updateTask(task.id, {
                              status: e.target.value as TaskStatus,
                            });
                          }}
                        >
                          {KANBAN_COLUMNS.map((opt) => (
                            <option key={opt.status} value={opt.status}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        <div className="folio-kcard-footer-right">
                          {hasNotes && (
                            <span title="Has notes">
                              <FileText size={13} />
                            </span>
                          )}
                          <ChevronRight size={14} aria-hidden="true" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {composerStatus === col.status ? (
                <form
                  className="folio-col-composer"
                  onSubmit={(e) => handleComposerSubmit(e, col.status)}
                >
                  <input
                    type="text"
                    className="folio-col-composer-input"
                    placeholder="Task name…"
                    value={composerName}
                    onChange={(e) => setComposerName(e.target.value)}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setComposerStatus(null);
                      }
                    }}
                  />
                  <div className="folio-col-composer-footer">
                    <input
                      type="date"
                      className="folio-inline-date"
                      value={composerDeadline}
                      onChange={(e) => setComposerDeadline(e.target.value)}
                      aria-label="Optional deadline"
                    />
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="folio-danger-cancel"
                        onClick={() => setComposerStatus(null)}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="folio-inline-submit"
                        disabled={!composerName.trim()}
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  className="folio-col-new-trigger"
                  onClick={() => handleOpenComposer(col.status)}
                >
                  <Plus size={14} />
                  <span>New task</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DashboardView({ onOpenQuickAdd }: DashboardViewProps) {
  const {
    tasks,
    activeView,
    searchQuery,
    setSearchQuery,
    addTask,
    getChildren,
    getBreadcrumbs,
  } = useTasks();

  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [localFilter, setLocalFilter] = useState('');
  const [quickName, setQuickName] = useState('');
  const [quickDeadline, setQuickDeadline] = useState('');

  const trimmedGlobalSearch = searchQuery.trim();
  const isGlobalSearch = trimmedGlobalSearch.length > 0;
  const showDashboardHome = activeView === 'dashboard' && !isGlobalSearch;

  const rootTasks = useMemo(() => getChildren(null), [getChildren]);

  const progress = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.completed || t.status === 'done').length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, pct };
  }, [tasks]);

  const filteredRootTasks = useMemo(() => {
    const q = localFilter.trim().toLowerCase();
    return rootTasks.filter((task) => {
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        task.name.toLowerCase().includes(q) ||
        task.notes.toLowerCase().includes(q) ||
        task.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [rootTasks, priorityFilter, localFilter]);

  const smartViewTasks = useMemo(() => {
    let list: Task[] = [];
    if (isGlobalSearch) {
      const q = trimmedGlobalSearch.toLowerCase();
      list = tasks
        .filter((task) => {
          if (task.name.toLowerCase().includes(q)) return true;
          if (task.notes.toLowerCase().includes(q)) return true;
          if (task.tags.some((tag) => tag.toLowerCase().includes(q))) return true;
          if (
            task.customFields.some(
              (field) =>
                field.label.toLowerCase().includes(q) ||
                field.value.toLowerCase().includes(q)
            )
          ) {
            return true;
          }
          return false;
        })
        .sort((a, b) => {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          return compareByDeadline(a, b);
        });
    } else {
      switch (activeView) {
        case 'today':
          list = tasks
            .filter((t) => !t.completed && isToday(t.deadline))
            .sort(compareByDeadline);
          break;
        case 'upcoming':
          list = tasks
            .filter((t) => !t.completed && isUpcoming(t.deadline))
            .sort(compareByDeadline);
          break;
        case 'overdue':
          list = tasks
            .filter((t) => isOverdue(t.deadline, t.completed))
            .sort(compareByDeadline);
          break;
        case 'completed':
          list = tasks
            .filter((t) => t.completed)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          break;
        default:
          list = [];
      }
    }

    if (priorityFilter !== 'all') {
      list = list.filter((t) => t.priority === priorityFilter);
    }
    return list;
  }, [tasks, activeView, isGlobalSearch, trimmedGlobalSearch, priorityFilter]);

  const getParentBreadcrumb = (task: Task): string | null => {
    if (!task.parentId) return null;
    const crumbs = getBreadcrumbs(task.id).slice(0, -1);
    if (crumbs.length === 0) return null;
    return crumbs.map((c) => c.name).join(' / ');
  };

  const handleInlineAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const name = quickName.trim();
    if (!name) return;
    addTask({
      name,
      parentId: null,
      deadline: quickDeadline || null,
      status: 'todo',
    });
    setQuickName('');
    setQuickDeadline('');
  };

  if (!showDashboardHome) {
    const viewMeta =
      activeView !== 'dashboard' ? SMART_VIEW_META[activeView] : null;

    return (
      <div className="folio-view-shell">
        <header className="folio-hero">
          <div className="folio-hero-left">
            <div className="folio-hero-icon-tile" aria-hidden="true">
              {isGlobalSearch ? (
                <Search size={19} />
              ) : activeView === 'today' ? (
                <Calendar size={19} />
              ) : activeView === 'upcoming' ? (
                <Clock size={19} />
              ) : activeView === 'completed' ? (
                <CheckCircle2 size={19} />
              ) : (
                <Inbox size={19} />
              )}
            </div>
            <div className="folio-hero-text">
              <div className="folio-hero-title-row">
                <h1 className="folio-hero-title">
                  {isGlobalSearch
                    ? `Search: “${trimmedGlobalSearch}”`
                    : viewMeta?.title ?? 'Tasks'}
                </h1>
                <span className="folio-count-badge">{smartViewTasks.length}</span>
              </div>
              <p className="folio-hero-subtitle">
                {isGlobalSearch
                  ? 'Matching tasks across all nested folders, notes, tags, and properties.'
                  : viewMeta?.subtitle}
              </p>
            </div>
          </div>

          <div className="folio-hero-right">
            {isGlobalSearch && (
              <button
                type="button"
                className="folio-ghost-btn"
                onClick={() => setSearchQuery('')}
              >
                <X size={14} />
                <span>Clear search</span>
              </button>
            )}
            <select
              className="folio-filter-select"
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as TaskPriority | 'all')
              }
              aria-label="Filter by priority"
            >
              <option value="all">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
              <option value="none">No Priority</option>
            </select>
            {activeView !== 'completed' && (
              <button
                type="button"
                className="folio-primary-cta"
                onClick={() => onOpenQuickAdd(null)}
              >
                <Plus size={14} strokeWidth={2.5} />
                <span>New Task</span>
              </button>
            )}
          </div>
        </header>

        <div className="folio-table-wrap">
          {smartViewTasks.length > 0 ? (
            <div className="folio-table-surface">
              <div className="folio-table-head">
                <span>Task</span>
                <span>Status · Priority · Deadline</span>
              </div>
              <div className="folio-task-list">
                {smartViewTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    breadcrumb={getParentBreadcrumb(task)}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="folio-empty-state">
              <div className="folio-empty-icon">
                {isGlobalSearch ? (
                  <Search size={19} />
                ) : activeView === 'overdue' ? (
                  <CheckCircle2 size={19} />
                ) : (
                  <Inbox size={19} />
                )}
              </div>
              <p className="folio-empty-title">
                {isGlobalSearch
                  ? 'No matching tasks'
                  : viewMeta?.emptyTitle ?? 'No tasks'}
              </p>
              <p className="folio-empty-subtitle">
                {isGlobalSearch
                  ? `Nothing matched “${trimmedGlobalSearch}”. Try another keyword or tag.`
                  : viewMeta?.emptySubtitle}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="folio-view-shell">
      {/* Hero Header */}
      <header className="folio-hero">
        <div className="folio-hero-left">
          <div className="folio-hero-icon-tile" aria-hidden="true">
            <Layers size={19} />
          </div>
          <div className="folio-hero-text">
            <div className="folio-hero-title-row">
              <h1 className="folio-hero-title">{getGreeting()}</h1>
              <span className="folio-hero-tag-pill">Workspace</span>
            </div>
            <p className="folio-hero-subtitle">
              {formatTodayHeader()} · Every task opens as a nested folder with subtasks, deadlines, and notes.
            </p>
          </div>
        </div>

        <div className="folio-hero-right">
          <div className="folio-progress-pill" title="Overall workspace completion">
            <span>Progress</span>
            <div className="folio-progress-pill-bar">
              <div
                className="folio-progress-pill-fill"
                style={{ width: `${progress.pct}%` }}
              />
            </div>
            <span className="folio-progress-pill-stat">
              {progress.done}/{progress.total} ({progress.pct}%)
            </span>
          </div>

          <button
            type="button"
            className="folio-primary-cta"
            onClick={() => onOpenQuickAdd(null)}
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>New Task</span>
          </button>
        </div>
      </header>

      {/* View Tabs & Filter Toolbar */}
      <div className="folio-toolbar">
        <div className="folio-tabs" role="tablist" aria-label="View mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'board'}
            className={`folio-tab-btn${viewMode === 'board' ? ' is-active' : ''}`}
            onClick={() => setViewMode('board')}
          >
            <Kanban size={14} />
            <span>Board</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'table'}
            className={`folio-tab-btn${viewMode === 'table' ? ' is-active' : ''}`}
            onClick={() => setViewMode('table')}
          >
            <Table2 size={14} />
            <span>Table</span>
          </button>
        </div>

        <div className="folio-toolbar-controls">
          <select
            className="folio-filter-select"
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as TaskPriority | 'all')
            }
            aria-label="Filter by priority"
          >
            <option value="all">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
            <option value="none">None</option>
          </select>

          <div className="folio-filter-search">
            <Search size={13} className="folio-filter-search-icon" />
            <input
              type="text"
              className="folio-filter-search-input"
              placeholder="Filter tasks…"
              value={localFilter}
              onChange={(e) => setLocalFilter(e.target.value)}
              aria-label="Filter tasks"
            />
            {localFilter && (
              <button
                type="button"
                className="folio-filter-clear"
                onClick={() => setLocalFilter('')}
                aria-label="Clear filter"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      {viewMode === 'board' ? (
        <KanbanBoard tasks={filteredRootTasks} parentId={null} />
      ) : (
        <div className="folio-table-wrap">
          <form className="folio-inline-add" onSubmit={handleInlineAdd}>
            <Plus size={15} className="folio-inline-add-icon" />
            <input
              type="text"
              className="folio-inline-add-input"
              placeholder="Add a top-level task or folder… press Enter"
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
              aria-label="New task name"
            />
            <input
              type="date"
              className="folio-inline-date"
              value={quickDeadline}
              onChange={(e) => setQuickDeadline(e.target.value)}
              aria-label="Optional deadline"
            />
            <button
              type="submit"
              className="folio-inline-submit"
              disabled={!quickName.trim()}
            >
              Add
            </button>
          </form>

          {filteredRootTasks.length > 0 ? (
            <div className="folio-table-surface">
              <div className="folio-table-head">
                <span>Task Folder</span>
                <span>Status · Subtasks · Priority · Deadline</span>
              </div>
              <div className="folio-task-list">
                {filteredRootTasks.map((task) => (
                  <TaskRow key={task.id} task={task} />
                ))}
              </div>
            </div>
          ) : (
            <div className="folio-empty-state">
              <div className="folio-empty-icon">
                <Folder size={19} />
              </div>
              <p className="folio-empty-title">No tasks match your filter</p>
              <p className="folio-empty-subtitle">
                Create a new task above or clear your active filters.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
