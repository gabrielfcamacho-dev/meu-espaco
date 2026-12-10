import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { DashboardStore } from '../core/dashboard.store';
import { TASK_COLUMNS } from '../core/labels';
import { TaskStatus } from '../core/models';

/** Janela "Nova tarefa". Abre quando store.newTaskStatus recebe um status. */
@Component({
  selector: 'app-task-dialog',
  imports: [FormsModule],
  template: `
    <dialog class="task-dialog" #dialog (close)="store.newTaskStatus.set(null)">
      <form #form="ngForm" (ngSubmit)="submit(form)">
        <div class="dialog-heading">
          <div>
            <span class="dialog-kicker">NOVA TAREFA</span>
            <h2>O que você precisa fazer?</h2>
          </div>
          <button class="dialog-close" type="button" aria-label="Fechar" (click)="dialog.close()">
            ×
          </button>
        </div>
        <label class="form-label" for="task-title">Nome da tarefa</label>
        <input
          class="dialog-input"
          id="task-title"
          name="title"
          #titleInput
          placeholder="Ex.: Preparar apresentação"
          required
          maxlength="255"
          [(ngModel)]="title"
        />
        <label class="form-label" for="task-project">Projeto</label>
        <select
          class="dialog-input"
          id="task-project"
          name="project_id"
          required
          [(ngModel)]="projectId"
        >
          @for (project of store.projects(); track project.id) {
            <option [ngValue]="project.id">{{ project.name }}</option>
          }
        </select>
        <label class="form-label" for="task-due-date">Prazo</label>
        <input
          class="dialog-input"
          id="task-due-date"
          name="due_date"
          type="date"
          [(ngModel)]="dueDate"
        />
        <label class="form-label" for="task-status">Status</label>
        <select class="dialog-input" id="task-status" name="status" [(ngModel)]="status">
          @for (column of columns; track column.status) {
            <option [ngValue]="column.status">{{ column.label }}</option>
          }
        </select>
        <div class="dialog-actions">
          <button class="cancel-button" type="button" (click)="dialog.close()">Cancelar</button>
          <button class="primary-button" type="submit" [disabled]="saving()">
            Criar tarefa <span>→</span>
          </button>
        </div>
      </form>
    </dialog>
  `,
})
export class TaskDialog {
  protected readonly store = inject(DashboardStore);
  protected readonly columns = TASK_COLUMNS;
  protected readonly saving = signal(false);

  protected readonly title = signal('');
  protected readonly projectId = signal<number | null>(null);
  protected readonly dueDate = signal('');
  protected readonly status = signal<TaskStatus>('todo');

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly titleInput = viewChild.required<ElementRef<HTMLInputElement>>('titleInput');

  constructor() {
    effect(() => {
      const status = this.store.newTaskStatus();
      const dialog = this.dialog().nativeElement;
      if (status && !dialog.open) {
        this.title.set('');
        this.dueDate.set('');
        this.status.set(status);
        this.projectId.set(this.store.projects()[0]?.id ?? null);
        dialog.showModal();
        this.titleInput().nativeElement.focus();
      } else if (!status && dialog.open) {
        dialog.close();
      }
    });
  }

  protected async submit(form: NgForm): Promise<void> {
    const projectId = this.projectId();
    if (form.invalid || projectId === null || this.saving()) return;
    this.saving.set(true);
    const created = await this.store.createTask({
      title: this.title().trim(),
      project_id: projectId,
      status: this.status(),
      due_date: this.dueDate() || null,
    });
    this.saving.set(false);
    if (created) this.dialog().nativeElement.close();
  }
}
