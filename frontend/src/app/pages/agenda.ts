import { Component, computed, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { DashboardStore } from '../core/dashboard.store';
import { addDays, longDay } from '../core/dates';
import { AgendaEvent } from '../core/models';
import { AgendaList } from '../shared/agenda-list';

@Component({
  selector: 'app-agenda-page',
  imports: [AgendaList],
  template: `
    <section class="page-intro">
      <div>
        <div class="date-eyebrow">PRÓXIMOS 7 DIAS</div>
        <h1>Agenda</h1>
        <p>Seus compromissos a partir de hoje.</p>
      </div>
    </section>
    <section class="panel agenda-panel full-page-panel">
      <div class="panel-heading">
        <div>
          <h2>Próximos compromissos</h2>
          <p>{{ todayLabel() }}</p>
        </div>
      </div>
      <app-agenda-list
        [events]="events()"
        mode="week"
        [emptyMessage]="error() || 'Nenhum compromisso nos próximos 7 dias.'"
      />
    </section>
  `,
})
export class AgendaPage {
  private readonly store = inject(DashboardStore);
  protected readonly events = signal<AgendaEvent[]>([]);
  protected readonly error = signal('');
  protected readonly todayLabel = computed(() => longDay(this.store.today()));

  constructor() {
    const today = this.store.today();
    inject(ApiService)
      .agenda({ from: today, to: addDays(today, 7) })
      .subscribe({
        next: (events) => this.events.set(events),
        error: () => this.error.set('Não foi possível carregar a agenda.'),
      });
  }
}
