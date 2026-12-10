import { Component, inject } from '@angular/core';
import { DashboardStore } from '../core/dashboard.store';
import { TaskBoard } from '../shared/task-board';

@Component({
  selector: 'app-tasks-page',
  imports: [TaskBoard],
  template: `
    <section class="page-intro tasks-page-intro">
      <div>
        <div class="date-eyebrow">ORGANIZE SEU DIA</div>
        <h1>Tarefas</h1>
        <p>Arraste os cartões para atualizar o andamento.</p>
      </div>
      <button class="primary-button" type="button" (click)="store.openNewTask()">
        <span>+</span> Nova tarefa
      </button>
    </section>
    <section class="panel tasks-panel full-page-panel">
      <div class="panel-heading task-heading">
        <div>
          <h2>Quadro de tarefas</h2>
          <p>Arraste tarefas entre as colunas</p>
        </div>
        <span class="filter-button">Todas as tarefas</span>
      </div>
      <app-task-board [tasks]="store.tasks()" [showEmpty]="true" />
    </section>
  `,
})
export class TasksPage {
  protected readonly store = inject(DashboardStore);
}
