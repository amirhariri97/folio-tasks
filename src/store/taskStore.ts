import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AddTaskInput,
  SmartView,
  SubtaskStats,
  Task,
  TaskStatus,
  ThemeMode,
} from '../types/task';

const TASKS_STORAGE_KEY = 'folio:tasks:v1';
const THEME_STORAGE_KEY = 'folio:theme:v1';

const VALID_STATUSES = new Set<TaskStatus>(['backlog', 'todo', 'in_progress', 'done']);

function isValidStatus(value: unknown): value is TaskStatus {
  return typeof value === 'string' && VALID_STATUSES.has(value as TaskStatus);
}

function normalizeTask(raw: Task): Task {
  const status: TaskStatus = isValidStatus(raw.status)
    ? raw.status
    : raw.completed
      ? 'done'
      : 'todo';
  return {
    ...raw,
    status,
    completed: status === 'done',
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    customFields: Array.isArray(raw.customFields) ? raw.customFields : [],
    notes: typeof raw.notes === 'string' ? raw.notes : '',
  };
}

function normalizeTasks(list: Task[]): Task[] {
  return list.map(normalizeTask);
}

export interface TaskContextValue {
  tasks: Task[];
  activeView: SmartView;
  activeFolderId: string | null;
  selectedTaskId: string | null;
  searchQuery: string;
  theme: ThemeMode;
  setActiveView: (view: SmartView) => void;
  openFolder: (taskId: string | null) => void;
  setSelectedTaskId: (taskId: string | null) => void;
  setSearchQuery: (query: string) => void;
  setTheme: (theme: ThemeMode) => void;
  addTask: (input: AddTaskInput) => Task;
  updateTask: (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => void;
  toggleComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  getChildren: (parentId: string | null) => Task[];
  getBreadcrumbs: (taskId: string) => Task[];
  getSubtaskStats: (taskId: string) => SubtaskStats;
  getTaskById: (taskId: string) => Task | undefined;
}

const TaskContext = createContext<TaskContextValue | null>(null);

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function offsetDateISO(daysFromToday: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + daysFromToday);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createSeedTasks(): Task[] {
  const now = new Date().toISOString();

  return [
    // 1. Product Launch (in_progress) — rich nested folder with subtasks across all 4 statuses
    {
      id: 'seed-launch',
      parentId: null,
      name: 'Product Launch',
      status: 'in_progress',
      completed: false,
      deadline: offsetDateISO(5),
      notes: 'Coordinate final polish, press assets, and macOS Apple Silicon rollout checklist for v1.0.',
      priority: 'high',
      tags: ['Launch', 'Milestone'],
      customFields: [
        { id: 'cf-1', label: 'Owner', value: 'Core Team' },
        { id: 'cf-2', label: 'Target', value: 'macOS Apple Silicon' },
      ],
      icon: '🚀',
      createdAt: now,
      updatedAt: now,
      order: 0,
    },
    {
      id: 'seed-launch-landing',
      parentId: 'seed-launch',
      name: 'Finalize landing page copy & visuals',
      status: 'done',
      completed: true,
      deadline: offsetDateISO(-1),
      notes: 'Hero headline, feature highlights, and interactive screenshots approved.',
      priority: 'medium',
      tags: ['Marketing', 'Copy'],
      customFields: [],
      icon: '✍️',
      createdAt: now,
      updatedAt: now,
      order: 0,
    },
    {
      id: 'seed-launch-press',
      parentId: 'seed-launch',
      name: 'Press & Media Kit',
      status: 'in_progress',
      completed: false,
      deadline: offsetDateISO(0),
      notes: 'Nested folder containing downloadable assets for reviewers and launch partners.',
      priority: 'high',
      tags: ['Press', 'Design'],
      customFields: [{ id: 'cf-3', label: 'Archive', value: 'Press Kit v1' }],
      icon: '📁',
      createdAt: now,
      updatedAt: now,
      order: 1,
    },
    {
      id: 'seed-launch-press-shots',
      parentId: 'seed-launch-press',
      name: 'Capture light & dark mode screenshots',
      status: 'done',
      completed: true,
      deadline: offsetDateISO(0),
      notes: 'Retina 2x captures on 14" MacBook Pro.',
      priority: 'medium',
      tags: ['Design'],
      customFields: [],
      createdAt: now,
      updatedAt: now,
      order: 0,
    },
    {
      id: 'seed-launch-press-notes',
      parentId: 'seed-launch-press',
      name: 'Draft release notes & changelog',
      status: 'in_progress',
      completed: false,
      deadline: offsetDateISO(0),
      notes: 'Keep it concise and highlight keyboard shortcuts and nested folders.',
      priority: 'medium',
      tags: ['Writing'],
      customFields: [],
      createdAt: now,
      updatedAt: now,
      order: 1,
    },
    {
      id: 'seed-launch-press-video',
      parentId: 'seed-launch-press',
      name: 'Record 45-second product walkthrough clip',
      status: 'todo',
      completed: false,
      deadline: offsetDateISO(2),
      notes: 'Show Kanban board, opening a task as a folder, and Cmd+K search.',
      priority: 'low',
      tags: ['Video'],
      customFields: [],
      createdAt: now,
      updatedAt: now,
      order: 2,
    },
    {
      id: 'seed-launch-notarize',
      parentId: 'seed-launch',
      name: 'Sign & notarize arm64 DMG build',
      status: 'todo',
      completed: false,
      deadline: offsetDateISO(2),
      notes: 'Verify Gatekeeper approval on a clean macOS machine.',
      priority: 'high',
      tags: ['Engineering', 'macOS'],
      customFields: [],
      createdAt: now,
      updatedAt: now,
      order: 2,
    },
    {
      id: 'seed-launch-postmortem',
      parentId: 'seed-launch',
      name: 'Prepare post-launch feedback survey',
      status: 'backlog',
      completed: false,
      deadline: offsetDateISO(9),
      notes: 'Short 3-question survey for early adopters.',
      priority: 'low',
      tags: ['Research'],
      customFields: [],
      createdAt: now,
      updatedAt: now,
      order: 3,
    },

    // 2. Q1 Planning (todo)
    {
      id: 'seed-q1',
      parentId: null,
      name: 'Q1 Planning',
      status: 'todo',
      completed: false,
      deadline: offsetDateISO(10),
      notes: 'Define quarterly priorities, capacity, and design milestones.',
      priority: 'medium',
      tags: ['Strategy', 'Roadmap'],
      customFields: [{ id: 'cf-4', label: 'Cadence', value: 'Weekly review' }],
      icon: '🧭',
      createdAt: now,
      updatedAt: now,
      order: 1,
    },
    {
      id: 'seed-q1-roadmap',
      parentId: 'seed-q1',
      name: 'Review customer feedback & top requests',
      status: 'in_progress',
      completed: false,
      deadline: offsetDateISO(-2),
      notes: 'Synthesize notes from beta interviews into top 5 themes.',
      priority: 'high',
      tags: ['Research'],
      customFields: [],
      createdAt: now,
      updatedAt: now,
      order: 0,
    },
    {
      id: 'seed-q1-budget',
      parentId: 'seed-q1',
      name: 'Outline infrastructure & tooling budget',
      status: 'todo',
      completed: false,
      deadline: offsetDateISO(4),
      notes: 'Include CI runners, Apple Developer account, and domain renewals.',
      priority: 'low',
      tags: ['Ops'],
      customFields: [],
      createdAt: now,
      updatedAt: now,
      order: 1,
    },

    // 3. Personal (backlog)
    {
      id: 'seed-personal',
      parentId: null,
      name: 'Personal',
      status: 'backlog',
      completed: false,
      deadline: null,
      notes: 'Errands, reading list, and weekend projects.',
      priority: 'none',
      tags: ['Life'],
      customFields: [],
      icon: '🌿',
      createdAt: now,
      updatedAt: now,
      order: 2,
    },
    {
      id: 'seed-personal-books',
      parentId: 'seed-personal',
      name: 'Order coffee beans & filter papers',
      status: 'todo',
      completed: false,
      deadline: offsetDateISO(0),
      notes: 'Light roast Ethiopian or Colombian whole beans.',
      priority: 'low',
      tags: ['Home'],
      customFields: [],
      createdAt: now,
      updatedAt: now,
      order: 0,
    },
    {
      id: 'seed-personal-trip',
      parentId: 'seed-personal',
      name: 'Book weekend train tickets',
      status: 'todo',
      completed: false,
      deadline: offsetDateISO(3),
      notes: 'Morning departure, window seat.',
      priority: 'medium',
      tags: ['Travel'],
      customFields: [],
      createdAt: now,
      updatedAt: now,
      order: 1,
    },

    // 4. Design System Polish (done)
    {
      id: 'seed-design',
      parentId: null,
      name: 'Design System Polish',
      status: 'done',
      completed: true,
      deadline: offsetDateISO(-1),
      notes: 'Refined typography rhythm, emerald progress indicators, and crisp hairline borders.',
      priority: 'medium',
      tags: ['Design', 'UI'],
      customFields: [],
      icon: '✨',
      createdAt: now,
      updatedAt: now,
      order: 3,
    },
    {
      id: 'seed-design-icons',
      parentId: 'seed-design',
      name: 'Audit icon stroke weights across sidebar',
      status: 'done',
      completed: true,
      deadline: offsetDateISO(-2),
      notes: 'Standardized on 1.75px stroke.',
      priority: 'low',
      tags: ['UI'],
      customFields: [],
      createdAt: now,
      updatedAt: now,
      order: 0,
    },
    {
      id: 'seed-design-tokens',
      parentId: 'seed-design',
      name: 'Align light & dark surface contrast tokens',
      status: 'done',
      completed: true,
      deadline: offsetDateISO(-1),
      notes: 'Verified AA contrast for muted labels and badges.',
      priority: 'medium',
      tags: ['Design'],
      customFields: [],
      createdAt: now,
      updatedAt: now,
      order: 1,
    },
  ];
}

function loadLocalTasks(): Task[] | null {
  try {
    const raw = window.localStorage.getItem(TASKS_STORAGE_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? normalizeTasks(parsed as Task[]) : null;
  } catch {
    return null;
  }
}

function saveLocalTasks(tasks: Task[]): void {
  try {
    window.localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export function TaskProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>(() => {
    if (typeof window !== 'undefined' && !window.folioAPI) {
      const local = loadLocalTasks();
      return local !== null ? local : createSeedTasks();
    }
    return [];
  });
  const [hydrated, setHydrated] = useState<boolean>(() => {
    return typeof window !== 'undefined' && !window.folioAPI;
  });

  const [activeView, setActiveViewState] = useState<SmartView>('dashboard');
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [theme, setThemeState] = useState<ThemeMode>(loadInitialTheme);

  const tasksRef = useRef<Task[]>(tasks);
  tasksRef.current = tasks;

  // Hydrate from Electron IPC when available
  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      if (typeof window === 'undefined' || !window.folioAPI) {
        setHydrated(true);
        return;
      }
      try {
        const loaded = await window.folioAPI.loadTasks();
        if (cancelled) return;
        if (loaded !== null && Array.isArray(loaded)) {
          setTasks(normalizeTasks(loaded));
        } else {
          const seeded = createSeedTasks();
          setTasks(seeded);
          void window.folioAPI.saveTasks(seeded);
        }
      } catch {
        if (cancelled) return;
        const local = loadLocalTasks();
        setTasks(local !== null ? local : createSeedTasks());
      } finally {
        if (!cancelled) {
          setHydrated(true);
        }
      }
    }

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist tasks on change after hydration
  useEffect(() => {
    if (!hydrated) return;
    if (typeof window === 'undefined') return;

    saveLocalTasks(tasks);
    if (window.folioAPI) {
      void window.folioAPI.saveTasks(tasks);
    }
  }, [tasks, hydrated]);

  // Persist theme
  const setTheme = useCallback((nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setActiveView = useCallback((view: SmartView) => {
    setActiveViewState(view);
    setActiveFolderId(null);
  }, []);

  const openFolder = useCallback((taskId: string | null) => {
    setActiveFolderId(taskId);
  }, []);

  const addTask = useCallback((input: AddTaskInput): Task => {
    const now = new Date().toISOString();
    const parentId = input.parentId ?? null;
    const status: TaskStatus = isValidStatus(input.status) ? input.status : 'todo';
    const siblings = tasksRef.current.filter((t) => t.parentId === parentId);
    const maxOrder = siblings.reduce((max, t) => Math.max(max, t.order), -1);

    const newTask: Task = {
      id: generateId(),
      parentId,
      name: input.name.trim() || 'Untitled Task',
      status,
      completed: status === 'done',
      deadline: input.deadline ?? null,
      notes: input.notes ?? '',
      priority: input.priority ?? 'none',
      tags: input.tags ?? [],
      customFields: input.customFields ?? [],
      icon: input.icon,
      createdAt: now,
      updatedAt: now,
      order: maxOrder + 1,
    };

    setTasks((prev) => [...prev, newTask]);
    return newTask;
  }, []);

  const updateTask = useCallback(
    (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      setTasks((prev) =>
        prev.map((task) => {
          if (task.id !== id) return task;

          let nextStatus = task.status;
          let nextCompleted = task.completed;

          if (updates.status !== undefined && isValidStatus(updates.status)) {
            nextStatus = updates.status;
            nextCompleted = nextStatus === 'done';
          } else if (updates.completed !== undefined) {
            nextCompleted = updates.completed;
            nextStatus = nextCompleted
              ? 'done'
              : task.status === 'done'
                ? 'todo'
                : task.status;
          }

          return {
            ...task,
            ...updates,
            status: nextStatus,
            completed: nextCompleted,
            updatedAt: now,
          };
        })
      );
    },
    []
  );

  const toggleComplete = useCallback((id: string) => {
    const now = new Date().toISOString();
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id) return task;
        const nextCompleted = !task.completed;
        const nextStatus: TaskStatus = nextCompleted ? 'done' : 'todo';
        return {
          ...task,
          status: nextStatus,
          completed: nextCompleted,
          updatedAt: now,
        };
      })
    );
  }, []);

  const deleteTask = useCallback((id: string) => {
    const currentTasks = tasksRef.current;
    const target = currentTasks.find((t) => t.id === id);
    if (!target) return;

    // Collect id and all descendants recursively
    const idsToDelete = new Set<string>([id]);
    let added = true;
    while (added) {
      added = false;
      for (const t of currentTasks) {
        if (t.parentId !== null && idsToDelete.has(t.parentId) && !idsToDelete.has(t.id)) {
          idsToDelete.add(t.id);
          added = true;
        }
      }
    }

    setTasks((prev) => prev.filter((t) => !idsToDelete.has(t.id)));

    setActiveFolderId((prevFolderId) => {
      if (prevFolderId && idsToDelete.has(prevFolderId)) {
        return target.parentId ?? null;
      }
      return prevFolderId;
    });

    setSelectedTaskId((prevSelectedId) => {
      if (prevSelectedId && idsToDelete.has(prevSelectedId)) {
        return null;
      }
      return prevSelectedId;
    });
  }, []);

  const taskMap = useMemo(() => {
    const map = new Map<string, Task>();
    for (const task of tasks) {
      map.set(task.id, task);
    }
    return map;
  }, [tasks]);

  const childrenMap = useMemo(() => {
    const map = new Map<string | null, Task[]>();
    for (const task of tasks) {
      const list = map.get(task.parentId) ?? [];
      list.push(task);
      map.set(task.parentId, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
    }
    return map;
  }, [tasks]);

  const getChildren = useCallback(
    (parentId: string | null): Task[] => {
      return childrenMap.get(parentId) ?? [];
    },
    [childrenMap]
  );

  const getTaskById = useCallback(
    (taskId: string): Task | undefined => {
      return taskMap.get(taskId);
    },
    [taskMap]
  );

  const getBreadcrumbs = useCallback(
    (taskId: string): Task[] => {
      const chain: Task[] = [];
      const visited = new Set<string>();
      let current = taskMap.get(taskId);
      while (current && !visited.has(current.id)) {
        visited.add(current.id);
        chain.unshift(current);
        current = current.parentId ? taskMap.get(current.parentId) : undefined;
      }
      return chain;
    },
    [taskMap]
  );

  const getSubtaskStats = useCallback(
    (taskId: string): SubtaskStats => {
      let total = 0;
      let completed = 0;
      const visited = new Set<string>([taskId]);
      const stack = [...(childrenMap.get(taskId) ?? [])];

      while (stack.length > 0) {
        const node = stack.pop()!;
        if (visited.has(node.id)) continue;
        visited.add(node.id);
        total += 1;
        if (node.completed) completed += 1;
        const grandChildren = childrenMap.get(node.id);
        if (grandChildren) {
          for (const child of grandChildren) {
            stack.push(child);
          }
        }
      }

      return { total, completed };
    },
    [childrenMap]
  );

  const value = useMemo<TaskContextValue>(
    () => ({
      tasks,
      activeView,
      activeFolderId,
      selectedTaskId,
      searchQuery,
      theme,
      setActiveView,
      openFolder,
      setSelectedTaskId,
      setSearchQuery,
      setTheme,
      addTask,
      updateTask,
      toggleComplete,
      deleteTask,
      getChildren,
      getBreadcrumbs,
      getSubtaskStats,
      getTaskById,
    }),
    [
      tasks,
      activeView,
      activeFolderId,
      selectedTaskId,
      searchQuery,
      theme,
      setActiveView,
      openFolder,
      setTheme,
      addTask,
      updateTask,
      toggleComplete,
      deleteTask,
      getChildren,
      getBreadcrumbs,
      getSubtaskStats,
      getTaskById,
    ]
  );

  return React.createElement(TaskContext.Provider, { value }, children);
}

export function useTasks(): TaskContextValue {
  const ctx = useContext(TaskContext);
  if (!ctx) {
    throw new Error('useTasks must be used within a TaskProvider');
  }
  return ctx;
}
