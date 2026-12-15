import React from 'react';
import {
  Calendar,
  Check,
  ChevronRight,
  FileText,
  Folder,
  Trash2,
} from 'lucide-react';
import type { Task, TaskStatus } from '../types/task';
import { useTasks } from '../store/taskStore';
import { formatDeadline } from '../utils/dateUtils';
import './views.css';

export interface TaskRowProps {
  task: Task;
  breadcrumb?: string | null;
  onOpenFolder?: (taskId: string) => void;
  onToggleComplete?: (taskId: string) => void;
  onDelete?: (taskId: string) => void;
}

const PRIORITY_LABELS: Record<Exclude<Task['priority'], 'none'>, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: 'Backlog',
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
};

export function TaskRow({
  task,
  breadcrumb,
  onOpenFolder,
  onToggleComplete,
  onDelete,
}: TaskRowProps) {
  const { openFolder, toggleComplete, deleteTask, getSubtaskStats } = useTasks();

  const stats = getSubtaskStats(task.id);
  const formattedDeadline = formatDeadline(task.deadline);
  const hasNotes = task.notes.trim().length > 0;
  const status: TaskStatus = task.status ?? (task.completed ? 'done' : 'todo');

  const handleOpen = () => {
    if (onOpenFolder) {
      onOpenFolder(task.id);
    } else {
      openFolder(task.id);
    }
  };

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleComplete) {
      onToggleComplete(task.id);
    } else {
      toggleComplete(task.id);
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete(task.id);
    } else {
      deleteTask(task.id);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleOpen();
    }
  };

  return (
    <div
      className={`folio-task-row${task.completed ? ' is-completed' : ''}`}
      role="button"
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        className={`folio-checkbox${task.completed ? ' is-checked' : ''}`}
        onClick={handleToggle}
        aria-label={
          task.completed
            ? `Mark "${task.name}" incomplete`
            : `Mark "${task.name}" complete`
        }
        aria-pressed={task.completed}
      >
        {task.completed && <Check size={11} strokeWidth={3} />}
      </button>

      <div className="folio-task-row-main">
        <div className="folio-task-row-title-line">
          {task.icon && (
            <span className="folio-task-row-emoji" aria-hidden="true">
              {task.icon}
            </span>
          )}
          <span className="folio-task-row-name">{task.name}</span>
        </div>
        {breadcrumb && (
          <span className="folio-task-row-breadcrumb" title={breadcrumb}>
            <Folder size={11} />
            <span>{breadcrumb}</span>
          </span>
        )}
      </div>

      <div className="folio-task-row-meta">
        <span className="folio-status-chip">
          <span className={`folio-status-dot status-${status}`} />
          <span>{STATUS_LABELS[status]}</span>
        </span>

        {stats.total > 0 && (
          <span
            className="folio-folder-badge"
            title={`${stats.completed} of ${stats.total} subtasks completed`}
          >
            <Folder size={12} />
            <span>
              {stats.completed}/{stats.total}
            </span>
          </span>
        )}

        {hasNotes && (
          <span className="folio-notes-indicator" title="Has notes">
            <FileText size={13} />
          </span>
        )}

        {task.priority !== 'none' && (
          <span
            className={`folio-priority-badge priority-${task.priority}`}
            title={`${PRIORITY_LABELS[task.priority]} priority`}
          >
            <span className={`folio-priority-dot priority-${task.priority}`} />
            <span>{PRIORITY_LABELS[task.priority]}</span>
          </span>
        )}

        {formattedDeadline.status !== 'none' && (
          <span
            className={`folio-deadline-pill status-${formattedDeadline.status}${
              task.completed ? ' is-completed' : ''
            }`}
          >
            <Calendar size={11} />
            <span>{formattedDeadline.label}</span>
          </span>
        )}

        <div className="folio-task-row-actions">
          <button
            type="button"
            className="folio-row-icon-btn is-danger"
            onClick={handleDelete}
            title="Delete task"
            aria-label={`Delete "${task.name}"`}
          >
            <Trash2 size={14} />
          </button>
          <ChevronRight size={15} className="folio-row-chevron" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
