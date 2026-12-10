import { Component, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { DashboardStore } from '../core/dashboard.store';
import { addDays, shortDayWithYear } from '../core/dates';
import { NewsSummary } from '../core/models';

@Component({
  selector: 'app-news-page',
  template: `
    <section class="page-intro">
      <div>
        <div class="date-eyebrow">RESUMOS DO DIA ANTERIOR</div>
        <h1>Notícias</h1>
        <p>Uma seleção dos acontecimentos mais recentes cadastrados.</p>
      </div>
    </section>
    <section class="news-list">
      @for (article of news(); track article.id) {
        <article class="panel news-list-item">
          <div class="news-category">
            <span></span>{{ article.category.toLocaleUpperCase('pt-BR') }} <i>·</i>
            {{ day(article.published_at) }}
          </div>
          <h2>
            @if (article.url) {
              <a [href]="article.url" target="_blank" rel="noopener noreferrer">{{
                article.title
              }}</a>
            } @else {
              {{ article.title }}
            }
          </h2>
          <p>{{ article.summary }}</p>
          <div class="news-source">
            <span class="source-avatar">{{ article.source.charAt(0) }}</span><span>{{
              article.source
            }}</span>
            <span class="source-separator">·</span
            ><span>{{ article.reading_minutes }} min de leitura</span>
          </div>
        </article>
      } @empty {
        <section class="panel full-page-panel">
          <p class="empty-state">
            {{ error() || 'Nenhum resumo de notícia cadastrado para ontem.' }}
          </p>
        </section>
      }
    </section>
  `,
})
export class NewsPage {
  protected readonly news = signal<NewsSummary[]>([]);
  protected readonly error = signal('');
  protected readonly day = shortDayWithYear;

  constructor() {
    const yesterday = addDays(inject(DashboardStore).today(), -1);
    inject(ApiService)
      .news({ date: yesterday })
      .subscribe({
        next: (news) => this.news.set(news),
        error: () => this.error.set('Não foi possível carregar as notícias.'),
      });
  }
}
