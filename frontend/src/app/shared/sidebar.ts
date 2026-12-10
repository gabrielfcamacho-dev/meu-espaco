import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DashboardStore } from '../core/dashboard.store';
import { projectColor } from '../core/labels';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  host: { class: 'sidebar' },
  template: `
    <a class="brand" routerLink="/" aria-label="Painel inicial">
      <span class="brand-mark" aria-hidden="true"><img src="favicon.svg" alt="" /></span>
      <span>Meu Espaço<span class="brand-period">.</span></span>
    </a>

    <div class="workspace-label">ESPAÇO DE TRABALHO</div>
    <nav class="main-nav" aria-label="Navegação principal">
      <a
        class="nav-link"
        routerLink="/"
        routerLinkActive="active"
        [routerLinkActiveOptions]="{ exact: true }"
        ><span class="nav-icon">⌂</span>Início</a
      >
      <a class="nav-link" routerLink="/projects" routerLinkActive="active"
        ><span class="nav-icon">▦</span>Projetos<span class="nav-count">{{
          store.projects().length
        }}</span></a
      >
      <a class="nav-link" routerLink="/agenda" routerLinkActive="active"
        ><span class="nav-icon">▣</span>Agenda</a
      >
      <a class="nav-link" routerLink="/tasks" routerLinkActive="active"
        ><span class="nav-icon">☷</span>Tarefas<span class="nav-count">{{
          store.tasks().length
        }}</span></a
      >
      <a class="nav-link" routerLink="/news" routerLinkActive="active"
        ><span class="nav-icon">◉</span>Notícias</a
      >
    </nav>

    <div class="sidebar-section-heading">
      <span>SEUS PROJETOS</span>
      <button class="icon-button sidebar-add" type="button" aria-label="Adicionar projeto">
        +
      </button>
    </div>
    <div class="sidebar-projects">
      @for (project of store.projects(); track project.id) {
        <a routerLink="/projects"
          ><span class="project-dot" [class]="'dot-' + color(project)"></span>{{ project.name }}</a
        >
      }
    </div>

    <div class="sidebar-bottom">
      <button class="profile-button" type="button">
        <span class="avatar avatar-profile">{{ store.initials() }}</span>
        <span class="profile-copy"
          ><strong>{{ store.profile()?.name }}</strong
          ><small>Plano pessoal</small></span
        >
        <span class="profile-menu">···</span>
      </button>
    </div>
  `,
})
export class Sidebar {
  protected readonly store = inject(DashboardStore);
  protected readonly color = projectColor;
}
