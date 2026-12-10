export type TaskStatus = 'todo' | 'progress' | 'done';

export interface Profile {
  name: string;
  first_name: string;
  initials: string;
  /** Data de hoje no servidor (Y-m-d), no fuso do painel. */
  today: string;
  timezone: string;
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  status: string;
  progress: number;
  color: string;
  team_initials: string[];
}

export interface Task {
  id: number;
  title: string;
  status: TaskStatus;
  due_date: string | null;
  assignee_initials: string | null;
  project: Project | null;
}

export interface AgendaEvent {
  id: number;
  title: string;
  starts_at: string;
  ends_at: string;
  location: string | null;
  category: string;
  attendee_initials: string[];
  project: Project | null;
}

export interface NewsSummary {
  id: number;
  title: string;
  summary: string;
  category: string;
  source: string;
  reading_minutes: number;
  published_at: string;
  url: string | null;
}

export interface NewTask {
  title: string;
  project_id: number;
  status: TaskStatus;
  due_date: string | null;
}
