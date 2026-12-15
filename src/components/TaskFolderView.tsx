import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CircleDot,
  FileText,
  Flag,
  Folder,
  Kanban,
  ListPlus,
  Plus,
  Search,
  Smile,
  Table2,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { CustomField, TaskPriority, TaskStatus } from '../types/task';
import { useTasks } from '../store/taskStore';
import { formatDeadline } from '../utils/dateUtils';
import { KANBAN_COLUMNS, KanbanBoard } from './DashboardView';
import { TaskRow } from './TaskRow';
import './views.css';

interface TaskFolderViewProps {
  taskId: string;
  onOpenQuickAdd: (parentId?: string | null) => void;
}

const CURATED_EMOJIS = [
  '📁', '🚀', '✨', '🎯', '📝', '💡',
  '📅', '🔥', '⚡️', '🎨', '🛠️', '📦',
  '🌱', '🧠', '📌', '✅', '🏠', '💼',
  '📚', '🎧', '✈️', '🧘', '🔖', '💬',
];

const PRIORITIES: { value: TaskPriority; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

type FolderTab = 'board' | 'table' | 'details';

export function TaskFolderView({ taskId, onOpenQuickAdd }: TaskFolderViewProps) {
  const {
    getTaskById,
    getChildren,
    getSubtaskStats,
    updateTask,
    toggleComplete,
    deleteTask,
    addTask,
    openFolder,
  } = useTasks();

  const task = getTaskById(taskId);
  const children = getChildren(taskId);
  const stats = getSubtaskStats(taskId);

  const [activeTab, setActiveTab] = useState<FolderTab>('board');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [localFilter, setLocalFilter] = useState('');

  const [titleDraft, setTitleDraft] = useState(task?.name ?? '');
  const [notesDraft, setNotesDraft] = useState(task?.notes ?? '');

  const [emojiOpen, setEmojiOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [tagInput, setTagInput] = useState('');
  const [addingCustomField, setAddingCustomField] = useState(false);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldValue, setNewFieldValue] = useState('');

  const [subtaskName, setSubtaskName] = useState('');
  const [subtaskDeadline, setSubtaskDeadline] = useState('');

  const emojiRef = useRef<HTMLDivElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setTitleDraft(task?.name ?? '');
    setNotesDraft(task?.notes ?? '');
    setEmojiOpen(false);
    setConfirmDelete(false);
    setAddingCustomField(false);
    setTagInput('');
    setLocalFilter('');
    setPriorityFilter('all');
  }, [taskId]);

  useEffect(() => {
    if (task && task.name !== titleDraft) {
      setTitleDraft(task.name);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task?.name]);

  useEffect(() => {
    if (task && task.notes !== notesDraft) {
      setNotesDraft(task.notes);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task?.notes]);

  useEffect(() => {
    const el = notesRef.current;
    if (!el || activeTab !== 'details') return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(120, el.scrollHeight)}px`;
  }, [notesDraft, activeTab, taskId]);

  useEffect(() => {
    if (!emojiOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target as Node)) {
        setEmojiOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [emojiOpen]);

  const filteredChildren = useMemo(() => {
    const q = localFilter.trim().toLowerCase();
    return children.filter((child) => {
      if (priorityFilter !== 'all' && child.priority !== priorityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        child.name.toLowerCase().includes(q) ||
        child.notes.toLowerCase().includes(q) ||
        child.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [children, priorityFilter, localFilter]);

  if (!task) {
    return (
      <div className="folio-view-shell">
        <div className="folio-details-wrap">
          <div className="folio-empty-state">
            <div className="folio-empty-icon">
              <Folder size={20} />
            </div>
            <p className="folio-empty-title">Task folder not found</p>
            <p className="folio-empty-subtitle">
              This task may have been deleted or moved.
            </p>
            <button
              type="button"
              className="folio-ghost-btn"
              onClick={() => openFolder(null)}
              style={{ marginTop: 6 }}
            >
              <ArrowLeft size={14} />
              <span>Back to Dashboard</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const taskStatus: TaskStatus =
    task.status ?? (task.completed ? 'done' : 'todo');
  const deadlineInfo = formatDeadline(task.deadline);
  const progressPct =
    stats.total > 0
      ? Math.round((stats.completed / stats.total) * 100)
      : task.completed
      ? 100
      : 0;

  const subtitleSummary =
    task.notes.trim().split('\n')[0] ||
    (deadlineInfo.status !== 'none'
      ? `Deadline: ${deadlineInfo.label} · Click Details / Info to add notes or custom properties.`
      : 'Add notes, deadlines, tags, or custom properties in Details / Info.');

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (!trimmed) {
      setTitleDraft(task.name);
      return;
    }
    if (trimmed !== task.name) {
      updateTask(task.id, { name: trimmed });
    }
  };

  const handleNotesChange = (value: string) => {
    setNotesDraft(value);
    updateTask(task.id, { notes: value });
  };

  const handleAddTag = () => {
    const cleaned = tagInput.trim().replace(/^#/, '');
    if (!cleaned) return;
    if (!task.tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      updateTask(task.id, { tags: [...task.tags, cleaned] });
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    updateTask(task.id, {
      tags: task.tags.filter((t) => t !== tagToRemove),
    });
  };

  const handleAddCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newFieldLabel.trim();
    const value = newFieldValue.trim();
    if (!label) return;

    const field: CustomField = {
      id:
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `cf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label,
      value,
    };

    updateTask(task.id, {
      customFields: [...task.customFields, field],
    });
    setNewFieldLabel('');
    setNewFieldValue('');
    setAddingCustomField(false);
  };

  const handleUpdateCustomField = (
    fieldId: string,
    patch: Partial<Pick<CustomField, 'label' | 'value'>>
  ) => {
    updateTask(task.id, {
      customFields: task.customFields.map((f) =>
        f.id === fieldId ? { ...f, ...patch } : f
      ),
    });
  };

  const handleRemoveCustomField = (fieldId: string) => {
    updateTask(task.id, {
      customFields: task.customFields.filter((f) => f.id !== fieldId),
    });
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    const name = subtaskName.trim();
    if (!name) return;
    addTask({
      name,
      parentId: task.id,
      deadline: subtaskDeadline || null,
      status: 'todo',
    });
    setSubtaskName('');
    setSubtaskDeadline('');
  };

  return (
    <div className="folio-view-shell">
      {/* Hero Header */}
      <header className="folio-hero">
        <div className="folio-hero-left">
          <div className="folio-emoji-picker-wrap" ref={emojiRef}>
            <button
              type="button"
              className="folio-hero-icon-tile is-interactive"
              onClick={() => setEmojiOpen((prev) => !prev)}
              title={task.icon ? 'Change icon' : 'Add icon'}
              aria-label={task.icon ? 'Change icon' : 'Add icon'}
            >
              {task.icon ? task.icon : <Smile size={19} />}
            </button>

            {emojiOpen && (
              <div
                className="folio-emoji-popover"
                role="dialog"
                aria-label="Choose icon"
              >
                <div className="folio-emoji-grid">
                  {CURATED_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="folio-emoji-option"
                      onClick={() => {
                        updateTask(task.id, { icon: emoji });
                        setEmojiOpen(false);
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                {task.icon && (
                  <button
                    type="button"
                    className="folio-emoji-remove"
                    onClick={() => {
                      updateTask(task.id, { icon: undefined });
                      setEmojiOpen(false);
                    }}
                  >
                    Remove icon
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="folio-hero-text">
            <div className="folio-hero-title-row">
              <input
                type="text"
                className={`folio-hero-title-input${
                  task.completed ? ' is-completed' : ''
                }`}
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  } else if (e.key === 'Escape') {
                    setTitleDraft(task.name);
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Untitled task"
                aria-label="Task name"
              />
              {task.tags[0] && (
                <span className="folio-hero-tag-pill">{task.tags[0]}</span>
              )}
              {deadlineInfo.status !== 'none' && (
                <span
                  className={`folio-deadline-pill status-${deadlineInfo.status}${
                    task.completed ? ' is-completed' : ''
                  }`}
                >
                  <Calendar size={11} />
                  <span>{deadlineInfo.label}</span>
                </span>
              )}
            </div>
            <p className="folio-hero-subtitle">{subtitleSummary}</p>
          </div>
        </div>

        <div className="folio-hero-right">
          <div className="folio-progress-pill" title="Subtask completion progress">
            <span>Progress</span>
            <div className="folio-progress-pill-bar">
              <div
                className="folio-progress-pill-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="folio-progress-pill-stat">
              {stats.total > 0
                ? `${stats.completed}/${stats.total} (${progressPct}%)`
                : task.completed
                ? 'Done'
                : '0/0 (0%)'}
            </span>
          </div>

          <button
            type="button"
            className="folio-primary-cta"
            onClick={() => onOpenQuickAdd(task.id)}
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>New Subtask</span>
          </button>
        </div>
      </header>

      {/* View Tabs & Filter Toolbar */}
      <div className="folio-toolbar">
        <div className="folio-tabs" role="tablist" aria-label="Folder view">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'board'}
            className={`folio-tab-btn${activeTab === 'board' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('board')}
          >
            <Kanban size={14} />
            <span>Board</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'table'}
            className={`folio-tab-btn${activeTab === 'table' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('table')}
          >
            <Table2 size={14} />
            <span>Table</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'details'}
            className={`folio-tab-btn${activeTab === 'details' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('details')}
          >
            <FileText size={14} />
            <span>Details / Info</span>
          </button>
        </div>

        {activeTab !== 'details' && (
          <div className="folio-toolbar-controls">
            <select
              className="folio-filter-select"
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as TaskPriority | 'all')
              }
              aria-label="Filter subtasks by priority"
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
                placeholder="Filter subtasks…"
                value={localFilter}
                onChange={(e) => setLocalFilter(e.target.value)}
                aria-label="Filter subtasks"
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
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'board' && (
        <KanbanBoard tasks={filteredChildren} parentId={task.id} />
      )}

      {activeTab === 'table' && (
        <div className="folio-table-wrap">
          <form className="folio-inline-add" onSubmit={handleAddSubtask}>
            <Plus size={15} className="folio-inline-add-icon" />
            <input
              type="text"
              className="folio-inline-add-input"
              placeholder="Add a subtask… press Enter"
              value={subtaskName}
              onChange={(e) => setSubtaskName(e.target.value)}
              aria-label="New subtask name"
            />
            <input
              type="date"
              className="folio-inline-date"
              value={subtaskDeadline}
              onChange={(e) => setSubtaskDeadline(e.target.value)}
              aria-label="Optional subtask deadline"
            />
            <button
              type="submit"
              className="folio-inline-submit"
              disabled={!subtaskName.trim()}
            >
              Add
            </button>
          </form>

          {filteredChildren.length > 0 ? (
            <div className="folio-table-surface">
              <div className="folio-table-head">
                <span>Subtask</span>
                <span>Status · Subtasks · Priority · Deadline</span>
              </div>
              <div className="folio-task-list">
                {filteredChildren.map((child) => (
                  <TaskRow key={child.id} task={child} />
                ))}
              </div>
            </div>
          ) : (
            <div className="folio-empty-state">
              <div className="folio-empty-icon">
                <Folder size={19} />
              </div>
              <p className="folio-empty-title">No subtasks yet</p>
              <p className="folio-empty-subtitle">
                Add subtasks above—every subtask opens as its own nested folder.
              </p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'details' && (
        <div className="folio-details-wrap">
          <div className="folio-details-actions-bar">
            <button
              type="button"
              className={`folio-complete-pill${
                task.completed ? ' is-completed' : ''
              }`}
              onClick={() => toggleComplete(task.id)}
              aria-pressed={task.completed}
            >
              <Check size={14} strokeWidth={2.5} />
              <span>{task.completed ? 'Completed' : 'Mark as Done'}</span>
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                className="folio-ghost-btn"
                onClick={() => setConfirmDelete(true)}
                title="Delete task"
                aria-label="Delete task"
              >
                <Trash2 size={14} />
                <span>Delete folder</span>
              </button>
            ) : (
              <div className="folio-delete-confirm" role="alert">
                <span>
                  Delete{stats.total > 0 ? ` (+${stats.total} subtasks)` : ''}?
                </span>
                <button
                  type="button"
                  className="folio-danger-btn"
                  onClick={() => deleteTask(task.id)}
                >
                  Confirm
                </button>
                <button
                  type="button"
                  className="folio-danger-cancel"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Notion-style Properties Block */}
          <section className="folio-properties" aria-label="Task properties">
            {/* Status */}
            <div className="folio-prop-row">
              <div className="folio-prop-label">
                <CircleDot size={14} />
                <span>Status</span>
              </div>
              <div className="folio-prop-value">
                <div className="folio-priority-pills" role="radiogroup" aria-label="Status">
                  {KANBAN_COLUMNS.map((col) => {
                    const active = taskStatus === col.status;
                    return (
                      <button
                        key={col.status}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`folio-priority-pill${active ? ' is-active' : ''}`}
                        onClick={() => updateTask(task.id, { status: col.status })}
                      >
                        <span className={`folio-status-dot status-${col.status}`} />
                        <span>{col.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Deadline */}
            <div className="folio-prop-row">
              <div className="folio-prop-label">
                <Calendar size={14} />
                <span>Deadline</span>
              </div>
              <div className="folio-prop-value">
                <input
                  type="date"
                  className="folio-prop-input"
                  value={task.deadline ?? ''}
                  onChange={(e) =>
                    updateTask(task.id, { deadline: e.target.value || null })
                  }
                  aria-label="Deadline date"
                />
                {deadlineInfo.status !== 'none' && (
                  <span
                    className={`folio-deadline-pill status-${deadlineInfo.status}${
                      task.completed ? ' is-completed' : ''
                    }`}
                  >
                    {deadlineInfo.label}
                  </span>
                )}
                {task.deadline && (
                  <button
                    type="button"
                    className="folio-tag-remove"
                    onClick={() => updateTask(task.id, { deadline: null })}
                    title="Clear deadline"
                    aria-label="Clear deadline"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Priority */}
            <div className="folio-prop-row">
              <div className="folio-prop-label">
                <Flag size={14} />
                <span>Priority</span>
              </div>
              <div className="folio-prop-value">
                <div
                  className="folio-priority-pills"
                  role="radiogroup"
                  aria-label="Priority"
                >
                  {PRIORITIES.map((p) => {
                    const active = task.priority === p.value;
                    return (
                      <button
                        key={p.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`folio-priority-pill${active ? ' is-active' : ''}`}
                        onClick={() => updateTask(task.id, { priority: p.value })}
                      >
                        {p.value !== 'none' && (
                          <span
                            className={`folio-priority-dot priority-${p.value}`}
                          />
                        )}
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Tags */}
            <div className="folio-prop-row">
              <div className="folio-prop-label">
                <Tag size={14} />
                <span>Tags</span>
              </div>
              <div className="folio-prop-value">
                {task.tags.map((tag) => (
                  <span key={tag} className="folio-tag-chip">
                    <span>{tag}</span>
                    <button
                      type="button"
                      className="folio-tag-remove"
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  className="folio-tag-input"
                  placeholder="+ Add tag"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddTag();
                    } else if (
                      e.key === 'Backspace' &&
                      !tagInput &&
                      task.tags.length > 0
                    ) {
                      handleRemoveTag(task.tags[task.tags.length - 1]);
                    }
                  }}
                  onBlur={handleAddTag}
                  aria-label="Add tag"
                />
              </div>
            </div>

            {/* Custom Fields ("Add more info") */}
            {task.customFields.map((field) => (
              <div key={field.id} className="folio-prop-row">
                <div className="folio-prop-label">
                  <ListPlus size={14} style={{ flexShrink: 0 }} />
                  <input
                    type="text"
                    className="folio-custom-field-label-input"
                    value={field.label}
                    onChange={(e) =>
                      handleUpdateCustomField(field.id, {
                        label: e.target.value,
                      })
                    }
                    placeholder="Property"
                    aria-label="Property name"
                  />
                </div>
                <div className="folio-prop-value">
                  <div className="folio-custom-field-value-wrap">
                    <input
                      type="text"
                      className="folio-prop-input folio-custom-field-value-input"
                      value={field.value}
                      onChange={(e) =>
                        handleUpdateCustomField(field.id, {
                          value: e.target.value,
                        })
                      }
                      placeholder="Empty"
                      aria-label={`${field.label} value`}
                    />
                    <button
                      type="button"
                      className="folio-tag-remove"
                      onClick={() => handleRemoveCustomField(field.id)}
                      title="Remove property"
                      aria-label={`Remove property ${field.label}`}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {addingCustomField ? (
              <form
                className="folio-add-prop-form"
                onSubmit={handleAddCustomField}
              >
                <input
                  type="text"
                  className="folio-prop-input"
                  placeholder="Label (e.g. Link, Owner)"
                  value={newFieldLabel}
                  onChange={(e) => setNewFieldLabel(e.target.value)}
                  autoFocus
                  style={{ width: 160 }}
                />
                <input
                  type="text"
                  className="folio-prop-input"
                  placeholder="Value"
                  value={newFieldValue}
                  onChange={(e) => setNewFieldValue(e.target.value)}
                  style={{ flex: 1, minWidth: 140 }}
                />
                <button
                  type="submit"
                  className="folio-inline-submit"
                  disabled={!newFieldLabel.trim()}
                >
                  Add
                </button>
                <button
                  type="button"
                  className="folio-danger-cancel"
                  onClick={() => {
                    setAddingCustomField(false);
                    setNewFieldLabel('');
                    setNewFieldValue('');
                  }}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <button
                type="button"
                className="folio-add-prop-btn"
                onClick={() => setAddingCustomField(true)}
              >
                <Plus size={14} />
                <span>Add more info</span>
              </button>
            )}
          </section>

          {/* Notes Card */}
          <section className="folio-notes-card" aria-label="Notes">
            <div className="folio-notes-label">
              <FileText size={13} />
              <span>Notes & Brief</span>
            </div>
            <textarea
              ref={notesRef}
              className="folio-notes-textarea"
              value={notesDraft}
              onChange={(e) => handleNotesChange(e.target.value)}
              placeholder="Add notes, links, or extra details…"
              rows={4}
              aria-label="Task notes"
            />
          </section>
        </div>
      )}
    </div>
  );
}
