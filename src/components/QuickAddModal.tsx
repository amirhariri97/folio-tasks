import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  FileText,
  Folder,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { useTasks } from '../store/taskStore';
import type { TaskPriority, TaskStatus } from '../types/task';

interface QuickAddModalProps {
  isOpen: boolean;
  defaultParentId: string | null;
  onClose: () => void;
}

interface FolderOption {
  id: string;
  label: string;
}

const STATUSES: { value: TaskStatus; label: string; dotColor: string }[] = [
  { value: 'backlog', label: 'Backlog', dotColor: 'var(--status-backlog)' },
  { value: 'todo', label: 'To Do', dotColor: 'var(--status-todo)' },
  {
    value: 'in_progress',
    label: 'In Progress',
    dotColor: 'var(--status-in-progress)',
  },
  { value: 'done', label: 'Done', dotColor: 'var(--status-done)' },
];

const PRIORITIES: { value: TaskPriority; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export function QuickAddModal({
  isOpen,
  defaultParentId,
  onClose,
}: QuickAddModalProps) {
  const { tasks, addTask, getChildren } = useTasks();

  const [name, setName] = useState('');
  const [parentId, setParentId] = useState<string>(defaultParentId ?? '');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [deadline, setDeadline] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('none');
  const [showMore, setShowMore] = useState(false);
  const [notes, setNotes] = useState('');
  const [tagsText, setTagsText] = useState('');

  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setParentId(defaultParentId ?? '');
      setStatus('todo');
      setDeadline('');
      setPriority('none');
      setShowMore(false);
      setNotes('');
      setTagsText('');

      requestAnimationFrame(() => {
        nameInputRef.current?.focus();
      });
    }
  }, [isOpen, defaultParentId]);

  const folderOptions = useMemo<FolderOption[]>(() => {
    const result: FolderOption[] = [];
    const visited = new Set<string>();

    const walk = (pid: string | null, depth: number) => {
      const children = getChildren(pid);
      for (const child of children) {
        if (visited.has(child.id)) continue;
        visited.add(child.id);
        const prefix = depth > 0 ? `${'\u00A0\u00A0'.repeat(depth)}↳ ` : '';
        const iconPrefix = child.icon ? `${child.icon} ` : '';
        result.push({
          id: child.id,
          label: `${prefix}${iconPrefix}${child.name || 'Untitled'}`,
        });
        walk(child.id, depth + 1);
      }
    };

    walk(null, 0);
    return result;
  }, [tasks, getChildren]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    const parsedTags = tagsText
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    addTask({
      name: trimmed,
      parentId: parentId || null,
      status,
      deadline: deadline || null,
      priority,
      notes: notes.trim(),
      tags: parsedTags,
    });

    onClose();
  };

  return (
    <div
      className="folio-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Create new task"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <form className="folio-modal" onSubmit={handleSubmit}>
        <div className="folio-modal-header">
          <span className="folio-modal-title-tag">
            <Sparkles size={12} strokeWidth={2.2} />
            New Task
          </span>
          <button
            type="button"
            className="folio-icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={15} strokeWidth={2} />
          </button>
        </div>

        <div className="folio-modal-body">
          <input
            ref={nameInputRef}
            type="text"
            className="folio-modal-name-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Task name…"
            autoComplete="off"
          />

          <div className="folio-modal-field">
            <span className="folio-modal-label">Status</span>
            <div className="folio-pill-group" role="group" aria-label="Status">
              {STATUSES.map((item) => {
                const selected = status === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    className={`folio-pill-btn${selected ? ' is-selected' : ''}${
                      item.value === 'done' ? ' is-done' : ''
                    }`}
                    onClick={() => setStatus(item.value)}
                  >
                    <span
                      className="folio-pill-dot"
                      style={{ backgroundColor: item.dotColor }}
                      aria-hidden="true"
                    />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="folio-modal-row">
            <label className="folio-modal-field">
              <span className="folio-modal-label">
                <Folder size={12} strokeWidth={2} />
                Parent folder
              </span>
              <select
                className="folio-modal-select"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
              >
                <option value="">Dashboard (Top level)</option>
                {folderOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="folio-modal-field">
              <span className="folio-modal-label">
                <Calendar size={12} strokeWidth={2} />
                Deadline
              </span>
              <input
                type="date"
                className="folio-modal-input"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </label>
          </div>

          <div className="folio-modal-field">
            <span className="folio-modal-label">Priority</span>
            <div className="folio-pill-group" role="group" aria-label="Priority">
              {PRIORITIES.map((item) => {
                const selected = priority === item.value;
                const toneClass =
                  item.value === 'high'
                    ? ' is-high'
                    : item.value === 'medium'
                      ? ' is-medium'
                      : item.value === 'low'
                        ? ' is-low'
                        : '';
                return (
                  <button
                    key={item.value}
                    type="button"
                    className={`folio-pill-btn${selected ? ' is-selected' : ''}${toneClass}`}
                    onClick={() => setPriority(item.value)}
                  >
                    {item.value !== 'none' && (
                      <span className="folio-pill-dot" aria-hidden="true" />
                    )}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            className="folio-more-toggle"
            onClick={() => setShowMore((prev) => !prev)}
            aria-expanded={showMore}
          >
            {showMore ? (
              <ChevronDown size={14} strokeWidth={2} />
            ) : (
              <ChevronRight size={14} strokeWidth={2} />
            )}
            <span>More info</span>
          </button>

          {showMore && (
            <div className="folio-more-section">
              <label className="folio-modal-field">
                <span className="folio-modal-label">
                  <FileText size={12} strokeWidth={2} />
                  Notes
                </span>
                <textarea
                  className="folio-modal-textarea"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add notes, links, or extra context…"
                />
              </label>

              <label className="folio-modal-field">
                <span className="folio-modal-label">
                  <Tag size={12} strokeWidth={2} />
                  Tags
                </span>
                <input
                  type="text"
                  className="folio-modal-input"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="design, launch, q1 (comma-separated)"
                />
              </label>
            </div>
          )}
        </div>

        <div className="folio-modal-footer">
          <span className="folio-modal-hint">Press Esc to cancel</span>
          <div className="folio-modal-actions">
            <button
              type="button"
              className="folio-secondary-btn"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="folio-primary-btn"
              disabled={!name.trim()}
            >
              Create Task
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
