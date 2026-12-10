import { Component, inject, input } from '@angular/core';
import { DashboardStore } from '../core/dashboard.store';
import { time, weekdayShortDay } from '../core/dates';
import { cycle } from '../core/labels';
import { AgendaEvent } from '../core/models';

/** Lista de compromissos. Em "day" mostra início e fim; em "week", início e o dia. */
@Component({
  selector: 'app-agenda-list',
  host: { class: 'agenda-list' },
  template: `
    @for (event of events(); track event.id) {
      <div class="agenda-item">
        <div class="agenda-time">
          <strong>{{ time(event.starts_at, store.timezone()) }}</strong>
          <span>{{
            mode() === 'day'
              ? time(event.ends_at, store.timezone())
              : weekdayShortDay(event.starts_at, store.timezone())
          }}</span>
        </div>
        <span
          class="agenda-line"
          [class]="'line-' + cycle(['purple', 'orange', 'blue'], $index)"
        ></span>
        <div class="agenda-event">
          <strong>{{ event.title }}</strong>
          <span
            >{{ event.location ?? 'Sem local definido' }} <i>·</i>
            {{ event.project?.name ?? (event.category === 'personal' ? 'Pessoal' : 'Geral') }}</span
          >
        </div>
        @if (event.category === 'personal') {
          <span class="agenda-tag">Pessoal</span>
        } @else {
          <div class="agenda-attendees">
            @for (initials of event.attendee_initials.slice(0, 3); track $index) {
              <span
                class="avatar mini-avatar"
                [class]="'avatar-' + cycle(['pink', 'green', 'blue'], $index)"
                >{{ initials }}</span
              >
            }
          </div>
        }
      </div>
    } @empty {
      <p class="empty-state">{{ emptyMessage() }}</p>
    }
  `,
})
export class AgendaList {
  readonly events = input.required<AgendaEvent[]>();
  readonly mode = input<'day' | 'week'>('day');
  readonly emptyMessage = input('Nenhum compromisso para hoje.');
  protected readonly store = inject(DashboardStore);
  protected readonly time = time;
  protected readonly weekdayShortDay = weekdayShortDay;
  protected readonly cycle = cycle;
}
