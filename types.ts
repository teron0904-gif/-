export interface Task {
  id: string;
  action: string;
  date: string; // ISO Date string
  time: string; // HH:mm
  stakeholders: string[];
  project: string;
  status: 'pending' | 'completed';
  createdAt: number;
}

export interface WeeklyReport {
  weekStart: string;
  totalTasks: number;
  completedTasks: number;
  projectBreakdown: { name: string; count: number }[];
  summary: string;
}

export enum ViewMode {
  DASHBOARD = 'DASHBOARD',
  REPORT = 'REPORT',
}
