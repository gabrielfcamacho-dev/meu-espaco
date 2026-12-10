import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
import { ApiService, apiErrorMessage } from './api.service';
import { toDay, weekRange } from './dates';
import { NewTask, Profile, Project, Task, TaskStatus } from './models';
import { ToastService } from './toast.service';

/**
 * Estado compartilhado entre as telas: perfil, projetos e tarefas.
 * Agenda e notícias são carregadas por cada tela, conforme o período que ela mostra.
 */
@Injectable({ providedIn: 'root' })
export class DashboardStore {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  readonly error = signal('');
  readonly profile = signal<Profile | null>(null);
  readonly projects = signal<Project[]>([]);
  readonly tasks = signal<Task[]>([]);

  /** Texto da busca de tarefas na barra superior. */
  readonly taskQuery = signal('');
  /** Status inicial quando a janela "Nova tarefa" está aberta; null quando fechada. */
  readonly newTaskStatus = signal<TaskStatus | null>(null);

  readonly today = computed(() => this.profile()?.today ?? toDay(new Date()));
  readonly timezone = computed(() => this.profile()?.timezone ?? 'America/Sao_Paulo');
  readonly initials = computed(() => this.profile()?.initials || '·');

  /** Tarefas desta semana (domingo a sábado) e as sem prazo: o que a tela Início mostra. */
  readonly weekTasks = computed(() => {
    const { start, end } = weekRange(this.today());
    return this.tasks().filter(
      (task) => !task.due_date || (task.due_date >= start && task.due_date <= end),
    );
  });

  load(): void {
    this.status.set('loading');
    forkJoin({
      profile: this.api.me(),
      projects: this.api.projects(),
      tasks: this.api.tasks(),
    }).subscribe({
      next: ({ profile, projects, tasks }) => {
        this.profile.set(profile);
        this.projects.set(projects);
        this.tasks.set(tasks);
        this.status.set('ready');
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error, 'Não foi possível carregar o painel.'));
        this.status.set('error');
      },
    });
  }

  openNewTask(status: TaskStatus = 'todo'): void {
    if (this.projects().length === 0) {
      this.toast.show('Cadastre um projeto antes de criar tarefas.', true);
      return;
    }
    this.newTaskStatus.set(status);
  }

  async createTask(input: NewTask): Promise<boolean> {
    try {
      const task = await firstValueFrom(this.api.createTask(input));
      this.tasks.update((tasks) => [task, ...tasks]);
      this.toast.show('Tarefa criada.');
      return true;
    } catch (error) {
      this.toast.show(apiErrorMessage(error, 'Não foi possível criar a tarefa.'), true);
      return false;
    }
  }

  /** Move na tela na hora e desfaz se o servidor recusar. */
  async moveTask(id: number, status: TaskStatus): Promise<void> {
    const previous = this.tasks();
    const task = previous.find((item) => item.id === id);
    if (!task || task.status === status) return;

    this.tasks.set([{ ...task, status }, ...previous.filter((item) => item.id !== id)]);
    try {
      await firstValueFrom(this.api.updateTaskStatus(id, status));
    } catch (error) {
      // Desfaz só esta tarefa, sem perder outras mudanças feitas enquanto isso.
      this.tasks.update((tasks) =>
        tasks.map((item) => (item.id === id ? { ...item, status: task.status } : item)),
      );
      this.toast.show(
        apiErrorMessage(error, 'Não foi possível atualizar o status da tarefa.'),
        true,
      );
    }
  }
}
