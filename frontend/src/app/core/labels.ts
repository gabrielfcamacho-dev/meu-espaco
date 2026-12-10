import { Project, Task, TaskStatus } from './models';
import { addDays, shortDay } from './dates';

const COLORS = ['violet', 'orange', 'green', 'blue'];

export const TASK_COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'todo', label: 'A fazer' },
  { status: 'progress', label: 'Em andamento' },
  { status: 'done', label: 'Concluído' },
];

export function projectColor(project: Pick<Project, 'color'> | null | undefined): string {
  return project && COLORS.includes(project.color) ? project.color : 'violet';
}

export function projectStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    active: 'Em andamento',
    review: 'Em revisão',
    planning: 'Planejamento',
  };
  return labels[status] ?? status.charAt(0).toUpperCase() + status.slice(1);
}

export function projectStatusClass(status: string): string {
  const classes: Record<string, string> = {
    active: 'progress',
    review: 'review',
    planning: 'planning',
  };
  return classes[status] ?? 'progress';
}

/** Rótulo do prazo no cartão: "✓ Concluída", "◷ Hoje", "◷ Amanhã", "◷ 12 dez", "Sem prazo". */
export function dueLabel(task: Task, today: string): string {
  if (task.status === 'done') return '✓ Concluída';
  if (!task.due_date) return 'Sem prazo';
  if (task.due_date === today) return '◷ Hoje';
  if (task.due_date === addDays(today, 1)) return '◷ Amanhã';
  return `◷ ${shortDay(task.due_date)}`;
}

/** Cores de avatar em rodízio, como no layout original. */
export function cycle<T>(values: T[], index: number): T {
  return values[index % values.length];
}
