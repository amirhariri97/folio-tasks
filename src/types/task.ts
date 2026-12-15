export type TaskPriority = 'none' | 'low' | 'medium' | 'high';

export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'done';

export interface CustomField {
  id: string;
  label: string;
  value: string;
}

export interface Task {
  id: string;
  parentId: string | null;
  name: string;
  status: TaskStatus;
  completed: boolean;
  deadline: string | null;
  notes: string;
  priority: TaskPriority;
  tags: string[];
  customFields: CustomField[];
  icon?: string;
  createdAt: string;
  updatedAt: string;
  order: number;
}

export type SmartView = 'dashboard' | 'today' | 'upcoming' | 'overdue' | 'completed';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface AddTaskInput {
  name: string;
  parentId?: string | null;
  status?: TaskStatus;
  deadline?: string | null;
  notes?: string;
  priority?: TaskPriority;
  tags?: string[];
  customFields?: CustomField[];
  icon?: string;
}

export interface SubtaskStats {
  total: number;
  completed: number;
}

export interface FolioAPI {
  loadTasks: () => Promise<Task[] | null>;
  saveTasks: (tasks: Task[]) => Promise<boolean>;
  onNewTask: (callback: () => void) => () => void;
  platform: string;
  isElectron: boolean;
}

declare global {
  interface Window {
    folioAPI?: FolioAPI;
  }
}
