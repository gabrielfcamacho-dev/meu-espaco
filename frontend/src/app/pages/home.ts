import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { DashboardStore } from '../core/dashboard.store';
import { addDays, fromNow, greeting, longDay, minutesBetween, shortDay, time } from '../core/dates';
import { AgendaEvent, NewsSummary } from '../core/models';
import { AgendaList } from '../shared/agenda-list';
import { ProjectList } from '../shared/project-list';
import { TaskBoard } from '../shared/task-board';

@Component({
  selector: 'app-home',
  imports: [RouterLink, AgendaList, ProjectList, TaskBoard],
  template: `
    <section class="welcome-row">
      <div>
        <div class="date-eyebrow">{{ todayLabel().toLocaleUpperCase('pt-BR') }}</div>
        <h1>
          {{ greeting()
          }}{{ store.profile()?.first_name ? ', ' + store.profile()?.first_name : '' }}
          <span class="wave">✳</span>
        </h1>
        <p class="welcome-subtitle">Aqui está o que está acontecendo no seu dia.</p>
      </div>
      <img class="welcome-art" src="welcome.svg" alt="" width="320" height="120" />
      <button class="primary-button" type="button" (click)="store.openNewTask()">
        <span>+</span> Nova tarefa
      </button>
    </section>

    <section class="stats-grid" aria-label="Resumo do dia">
      <article class="stat-card">
        <div class="stat-top">
          <span>Projetos ativos</span><span class="stat-icon stat-violet">▦</span>
        </div>
        <div class="stat-value">
          {{ pad(projectStats().active) }} <span class="stat-note positive">↗ em andamento</span>
        </div>
        <div class="stat-bottom">
          <span class="mini-progress"
            ><i [style.width.%]="projectStats().averageProgress"></i
          ></span>
          <span>{{ projectStats().onTrack }} de {{ projectStats().active }} no ritmo</span>
        </div>
      </article>
      <article class="stat-card">
        <div class="stat-top">
          <span>Tarefas para hoje</span><span class="stat-icon stat-orange">☷</span>
        </div>
        <div class="stat-value">
          {{ pad(taskStats().dueToday) }}
          <span class="stat-note">· {{ taskStats().completed }} concluídas</span>
        </div>
        <div class="stat-bottom">
          <span class="mini-progress orange-progress"
            ><i [style.width.%]="taskStats().percent"></i
          ></span>
          <span>{{ taskStats().percent }}% concluído</span>
        </div>
      </article>
      <article class="stat-card">
        <div class="stat-top">
          <span>Próximo compromisso</span><span class="stat-icon stat-blue">▣</span>
        </div>
        @if (nextEvent(); as event) {
          <div class="stat-value stat-meeting">
            {{ time(event.starts_at, store.timezone()) }}
            <span class="stat-note">{{ fromNow(event.starts_at) }}</span>
          </div>
          <div class="stat-bottom meeting-bottom">
            <span class="meeting-avatar">{{ event.attendee_initials[0] ?? store.initials() }}</span>
            <span>{{ event.title }}</span>
            <span class="meeting-duration"
              >{{ minutesBetween(event.starts_at, event.ends_at) }} min</span
            >
          </div>
        } @else {
          <div class="stat-value stat-meeting">
            — <span class="stat-note">sem compromissos</span>
          </div>
          <div class="stat-bottom meeting-bottom">
            <span>Nenhum compromisso restante hoje</span>
          </div>
        }
      </article>
    </section>

    <div class="top-grid">
      <section class="panel projects-panel">
        <div class="panel-heading">
          <div>
            <h2>Seus projetos</h2>
            <p>Continue de onde parou</p>
          </div>
          <a class="text-link" routerLink="/projects">Ver todos <span>→</span></a>
        </div>
        <app-project-list [projects]="store.projects()" />
      </section>

      <section class="panel news-panel">
        <div class="panel-heading news-heading">
          <div>
            <h2>O mundo em resumo</h2>
            <p>O que aconteceu ontem</p>
          </div>
          <span class="news-date">{{ yesterdayLabel() }}</span>
        </div>
        @for (article of news(); track article.id) {
          @if ($first) {
            <article class="news-feature">
              <div class="news-category">
                <span></span> {{ article.category.toLocaleUpperCase('pt-BR') }}
              </div>
              <h3>{{ article.title }}</h3>
              <p>{{ article.summary }}</p>
              <div class="news-source">
                <span class="source-avatar">{{ article.source.charAt(0) }}</span><span>{{
                  article.source
                }}</span>
                <span class="source-separator">·</span
                ><span>{{ article.reading_minutes }} min de leitura</span>
              </div>
            </article>
            @if (news().length > 1) {
              <div class="news-divider"></div>
            }
          } @else {
            <article class="news-brief">
              <span class="brief-bullet" [class]="$index % 2 ? 'brief-blue' : 'brief-green'"></span>
              <div>
                <span class="brief-category">{{
                  article.category.toLocaleUpperCase('pt-BR')
                }}</span>
                <p>{{ article.title }}</p>
              </div>
              <span class="brief-arrow">↗</span>
            </article>
          }
        } @empty {
          <p class="empty-state">
            {{ newsError() || 'Nenhum resumo de notícia cadastrado para ontem.' }}
          </p>
        }
        <a class="news-more" routerLink="/news">Ver mais notícias <span>→</span></a>
      </section>
    </div>

    <div class="bottom-grid">
      <section class="panel agenda-panel">
        <div class="panel-heading">
          <div>
            <h2>Sua agenda</h2>
            <p>{{ todayLabel() }}</p>
          </div>
          <button class="icon-button panel-more" type="button" aria-label="Mais opções da agenda">
            ···
          </button>
        </div>
        <app-agenda-list
          [events]="events()"
          [emptyMessage]="agendaError() || 'Nenhum compromisso para hoje.'"
        />
        <a class="agenda-more" routerLink="/agenda">Abrir agenda completa <span>→</span></a>
      </section>

      <section class="panel tasks-panel">
        <div class="panel-heading task-heading">
          <div>
            <h2>Minhas tarefas</h2>
            <p>Um passo de cada vez</p>
          </div>
          <button class="filter-button" type="button">Esta semana <span>⌄</span></button>
        </div>
        <app-task-board [tasks]="store.weekTasks()" />
      </section>
    </div>
  `,
})
export class Home {
  protected readonly store = inject(DashboardStore);
  private readonly api = inject(ApiService);

  protected readonly events = signal<AgendaEvent[]>([]);
  protected readonly news = signal<NewsSummary[]>([]);
  protected readonly agendaError = signal('');
  protected readonly newsError = signal('');
  /** Atualizado a cada minuto para "próximo compromisso" e a saudação acompanharem o relógio. */
  private readonly now = signal(Date.now());

  protected readonly time = time;
  protected readonly fromNow = (iso: string) => fromNow(iso, this.now());
  protected readonly minutesBetween = minutesBetween;
  protected readonly pad = (value: number) => String(value).padStart(2, '0');

  protected readonly todayLabel = computed(() => longDay(this.store.today()));
  protected readonly yesterdayLabel = computed(() => shortDay(addDays(this.store.today(), -1)));
  protected readonly greeting = computed(() =>
    greeting(this.store.timezone(), new Date(this.now())),
  );

  protected readonly projectStats = computed(() => {
    const active = this.store
      .projects()
      .filter((project) => ['active', 'review'].includes(project.status));
    const total = active.reduce((sum, project) => sum + project.progress, 0);
    return {
      active: active.length,
      averageProgress: active.length ? total / active.length : 0,
      onTrack: active.filter((project) => project.progress >= 50).length,
    };
  });

  protected readonly taskStats = computed(() => {
    const tasks = this.store.weekTasks();
    const today = this.store.today();
    const completed = tasks.filter((task) => task.status === 'done').length;
    return {
      dueToday: tasks.filter((task) => task.due_date === today && task.status !== 'done').length,
      completed,
      percent: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
    };
  });

  protected readonly nextEvent = computed(() =>
    this.events().find((event) => new Date(event.starts_at).getTime() > this.now()),
  );

  constructor() {
    const today = this.store.today();
    this.api.agenda({ from: today, to: today }).subscribe({
      next: (events) => this.events.set(events),
      error: () => this.agendaError.set('Não foi possível carregar a agenda.'),
    });
    this.api.news({ date: addDays(today, -1), limit: 3 }).subscribe({
      next: (news) => this.news.set(news),
      error: () => this.newsError.set('Não foi possível carregar as notícias.'),
    });
    const timer = setInterval(() => this.now.set(Date.now()), 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
