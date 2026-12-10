import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { DashboardStore } from './core/dashboard.store';
import { ToastService } from './core/toast.service';
import { Sidebar } from './shared/sidebar';
import { TaskDialog } from './shared/task-dialog';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Sidebar, TaskDialog],
  host: { '(document:keydown)': 'onKeydown($event)' },
  template: `
    @switch (store.status()) {
      @case ('error') {
        <main class="setup-page">
          <section class="setup-card">
            <span class="brand setup-brand"
              ><span class="brand-mark" aria-hidden="true"><img src="favicon.svg" alt="" /></span
              ><span>Meu Espaço<span class="brand-period">.</span></span></span
            >
            <span class="setup-eyebrow">NÃO FOI POSSÍVEL CARREGAR</span>
            <h1>O painel não conseguiu falar com o servidor</h1>
            <p>{{ store.error() }}</p>
            <ol>
              <li>
                Confira se os contêineres estão no ar:
                <code>docker compose -f docker/compose.yaml ps</code>.
              </li>
              <li>
                Confira <code>DB_HOST</code>, <code>DB_PORT</code>, <code>DB_DATABASE</code>,
                <code>DB_USERNAME</code> e <code>DB_PASSWORD</code> no <code>backend/.env</code>.
              </li>
              <li>
                Veja o log da API: <code>docker compose -f docker/compose.yaml logs -f api</code>.
              </li>
            </ol>
            <p class="setup-footnote">
              <button class="primary-button" type="button" (click)="store.load()">
                Tentar de novo
              </button>
            </p>
          </section>
        </main>
      }
      @default {
        <div class="app-shell">
          <app-sidebar />
          <main class="main-content">
            <header class="topbar">
              <div class="breadcrumbs">
                Meu espaço <span>/</span> <strong>{{ route().label }}</strong>
              </div>
              <div class="topbar-actions">
                @if (route().search) {
                  <label class="search-box">
                    <span class="search-icon">⌕</span>
                    <input
                      #search
                      type="search"
                      placeholder="Buscar tarefas..."
                      aria-label="Buscar tarefas"
                      [value]="store.taskQuery()"
                      (input)="store.taskQuery.set(search.value)"
                    />
                    <kbd>Ctrl K</kbd>
                  </label>
                }
                <button class="top-icon-button" type="button" aria-label="Notificações">
                  ♧<span class="notification-dot"></span>
                </button>
                <span class="avatar avatar-top">{{ store.initials() }}</span>
              </div>
            </header>
            <div class="dashboard-content">
              @if (store.status() === 'ready') {
                <router-outlet />
              } @else {
                <p class="empty-state">Carregando…</p>
              }
              <footer class="footer-note">
                <span>Feito para deixar seu dia mais leve</span><span>✦</span>
              </footer>
            </div>
          </main>
        </div>
        <app-task-dialog />
      }
    }
    <div
      class="dashboard-toast"
      role="status"
      aria-live="polite"
      [class.toast-visible]="toast.visible()"
      [class.toast-error]="toast.isError()"
    >
      {{ toast.message() }}
    </div>
  `,
})
export class App {
  protected readonly store = inject(DashboardStore);
  protected readonly toast = inject(ToastService);
  private readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);

  /** Dados (label, search) da rota atual, para a barra superior. */
  protected readonly route = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => {
        let route = this.activatedRoute;
        while (route.firstChild) route = route.firstChild;
        return route.snapshot.data as { label?: string; search?: boolean };
      }),
    ),
    { initialValue: {} as { label?: string; search?: boolean } },
  );

  constructor() {
    this.store.load();
    // A busca vale só para a tela onde foi digitada.
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.store.taskQuery.set(''));
  }

  protected onKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      const search = this.search();
      if (search) {
        event.preventDefault();
        search.nativeElement.focus();
      }
    }
  }
}
