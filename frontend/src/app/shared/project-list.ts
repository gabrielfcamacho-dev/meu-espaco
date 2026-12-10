import { Component, input } from '@angular/core';
import { Project } from '../core/models';
import { cycle, projectColor, projectStatusClass, projectStatusLabel } from '../core/labels';

@Component({
  selector: 'app-project-list',
  host: { class: 'project-list' },
  template: `
    @for (project of projects(); track project.id) {
      <article class="project-row">
        <span class="project-avatar" [class]="'project-avatar-' + color(project)">{{
          project.name.charAt(0)
        }}</span>
        <div class="project-info">
          <div class="project-name-line">
            <strong>{{ project.name }}</strong>
            <span class="project-status" [class]="'status-' + statusClass(project.status)">{{
              statusLabel(project.status)
            }}</span>
          </div>
          <span>{{ project.description }}</span>
        </div>
        <div class="project-progress">
          <div class="progress-label">
            <span>Progresso</span><strong>{{ project.progress }}%</strong>
          </div>
          <div class="progress-track" [class]="color(project) + '-track'">
            <i [style.width.%]="project.progress"></i>
          </div>
        </div>
        <div class="project-people">
          @for (initials of project.team_initials.slice(0, 3); track $index) {
            <span
              class="avatar mini-avatar"
              [class]="'avatar-' + cycle(['purple', 'pink', 'yellow'], $index)"
              >{{ initials }}</span
            >
          }
        </div>
      </article>
    } @empty {
      <p class="empty-state">Nenhum projeto cadastrado ainda.</p>
    }
  `,
})
export class ProjectList {
  readonly projects = input.required<Project[]>();
  protected readonly color = projectColor;
  protected readonly statusLabel = projectStatusLabel;
  protected readonly statusClass = projectStatusClass;
  protected readonly cycle = cycle;
}
