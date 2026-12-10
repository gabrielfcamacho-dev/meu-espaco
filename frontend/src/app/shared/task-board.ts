import { Component, computed, inject, input, signal } from '@angular/core';
import { DashboardStore } from '../core/dashboard.store';
import { TASK_COLUMNS, dueLabel, projectColor } from '../core/labels';
import { Task, TaskStatus } from '../core/models';

/** Quadro Kanban: arraste um cartão para outra coluna para mudar o status. */
@Component({
  selector: 'app-task-board',
  host: { class: 'task-board' },
  template: `
    @for (column of columns(); track column.status) {
      <div class="task-column">
        <div class="column-heading">
          <span><i class="column-dot" [class]="column.status + '-dot'"></i>{{ column.label }}</span>
          <span class="column-count">{{ column.tasks.length }}</span>
          <button
            class="column-add"
            type="button"
            [attr.aria-label]="'Adicionar tarefa: ' + column.label"
            (click)="store.openNewTask(column.status)"
          >
            +
          </button>
        </div>
        <div
          class="task-list"
          [class.drag-over]="dragOver() === column.status"
          (dragover)="onDragOver($event, column.status)"
          (dragleave)="onDragLeave($event, column.status)"
          (drop)="onDrop($event, column.status)"
        >
          @for (task of column.tasks; track task.id) {
            <article
              class="task-card"
              [class.task-complete]="task.status === 'done'"
              [class.dragging]="dragged() === task.id"
              [hidden]="!matches(task)"
              draggable="true"
              (dragstart)="onDragStart($event, task)"
              (dragend)="onDragEnd()"
            >
              <div class="task-card-top">
                <span class="task-project-label" [class]="'label-' + color(task.project)">{{
                  (task.project?.name ?? 'Sem projeto').toLocaleUpperCase('pt-BR')
                }}</span>
                <button class="task-menu" type="button" aria-label="Opções da tarefa">···</button>
              </div>
              <p>
                @if (task.status === 'done') {
                  <span class="completed-check">✓ </span>
                }
                {{ task.title }}
              </p>
              <div class="task-card-bottom">
                <span
                  class="task-due"
                  [class.due-done]="task.status === 'done'"
                  [class.due-today]="task.status !== 'done' && task.due_date === store.today()"
                  >{{ due(task, store.today()) }}</span
                >
                <span class="avatar mini-avatar avatar-purple">{{
                  task.assignee_initials ?? store.initials()
                }}</span>
              </div>
            </article>
          } @empty {
            @if (showEmpty()) {
              <p class="empty-state">Nenhuma tarefa nesta coluna.</p>
            }
          }
        </div>
      </div>
    }
  `,
})
export class TaskBoard {
  readonly tasks = input.required<Task[]>();
  readonly showEmpty = input(false);

  protected readonly store = inject(DashboardStore);
  protected readonly color = projectColor;
  protected readonly due = dueLabel;
  protected readonly dragged = signal<number | null>(null);
  protected readonly dragOver = signal<TaskStatus | null>(null);

  protected readonly columns = computed(() =>
    TASK_COLUMNS.map((column) => ({
      ...column,
      tasks: this.tasks().filter((task) => task.status === column.status),
    })),
  );

  private readonly query = computed(() => this.store.taskQuery().trim().toLocaleLowerCase('pt-BR'));

  protected matches(task: Task): boolean {
    const query = this.query();
    if (!query) return true;
    return `${task.title} ${task.project?.name ?? ''}`.toLocaleLowerCase('pt-BR').includes(query);
  }

  protected onDragStart(event: DragEvent, task: Task): void {
    this.dragged.set(task.id);
    event.dataTransfer?.setData('text/plain', String(task.id));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  protected onDragEnd(): void {
    this.dragged.set(null);
    this.dragOver.set(null);
  }

  protected onDragOver(event: DragEvent, status: TaskStatus): void {
    const task = this.draggedTask();
    if (!task) return;
    event.preventDefault();
    this.dragOver.set(task.status === status ? null : status);
  }

  protected onDragLeave(event: DragEvent, status: TaskStatus): void {
    const target = event.currentTarget as HTMLElement;
    if (!target.contains(event.relatedTarget as Node | null) && this.dragOver() === status)
      this.dragOver.set(null);
  }

  protected onDrop(event: DragEvent, status: TaskStatus): void {
    event.preventDefault();
    const task = this.draggedTask();
    this.onDragEnd();
    if (task) void this.store.moveTask(task.id, status);
  }

  private draggedTask(): Task | undefined {
    const id = this.dragged();
    return this.tasks().find((task) => task.id === id);
  }
}
