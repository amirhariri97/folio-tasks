import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('folioAPI', {
  loadTasks: () => ipcRenderer.invoke('folio:load-tasks'),
  saveTasks: (tasks: unknown[]) => ipcRenderer.invoke('folio:save-tasks', tasks),
  onNewTask: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on('folio:new-task', listener);
    return () => {
      ipcRenderer.removeListener('folio:new-task', listener);
    };
  },
  platform: process.platform,
  isElectron: true,
});
