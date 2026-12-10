import { Component, inject } from '@angular/core';
import { DashboardStore } from '../core/dashboard.store';
import { ProjectList } from '../shared/project-list';

@Component({
  selector: 'app-projects-page',
  imports: [ProjectList],
  template: `
    <section class="page-intro">
      <div>
        <div class="date-eyebrow">SEU ESPAÇO DE TRABALHO</div>
        <h1>Projetos</h1>
        <p>Acompanhe o andamento de cada projeto.</p>
      </div>
    </section>
    <section class="panel projects-panel full-page-panel">
      <div class="panel-heading">
        <div>
          <h2>Todos os projetos</h2>
          <p>
            {{ store.projects().length }}
            {{ store.projects().length === 1 ? 'projeto cadastrado' : 'projetos cadastrados' }}
          </p>
        </div>
      </div>
      <app-project-list [projects]="store.projects()" />
    </section>
  `,
})
export class ProjectsPage {
  protected readonly store = inject(DashboardStore);
}
