import { Task } from '../types';

const STORAGE_KEY = 'voice_task_ai_data';

export const getTasks = (): Task[] => {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
};

export const saveTask = (task: Omit<Task, 'id' | 'createdAt' | 'status'>): Task => {
  const tasks = getTasks();
  const newTask: Task = {
    ...task,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    status: 'pending',
  };
  tasks.push(newTask);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  return newTask;
};

export const updateTaskStatus = (id: string, status: 'pending' | 'completed') => {
  const tasks = getTasks();
  const updated = tasks.map(t => t.id === id ? { ...t, status } : t);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
};

export const updateTask = (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => {
  const tasks = getTasks();
  const updated = tasks.map(t => t.id === id ? { ...t, ...updates } : t);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
};

export const deleteTask = (id: string) => {
  const tasks = getTasks();
  const updated = tasks.filter(t => t.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
};