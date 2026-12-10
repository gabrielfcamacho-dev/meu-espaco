import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { AgendaEvent, NewTask, NewsSummary, Profile, Project, Task, TaskStatus } from './models';

const API = environment.apiUrl;

/** Acesso à API Laravel (environment.apiUrl, sempre relativa: /api). Todas as respostas vêm em { data: ... }. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  me(): Observable<Profile> {
    return this.get<Profile>(`${API}/me`);
  }

  projects(): Observable<Project[]> {
    return this.get<Project[]>(`${API}/projects`);
  }

  tasks(): Observable<Task[]> {
    return this.get<Task[]>(`${API}/tasks`);
  }

  agenda(range: { from?: string; to?: string } = {}): Observable<AgendaEvent[]> {
    return this.get<AgendaEvent[]>(`${API}/agenda`, range);
  }

  news(filter: { date?: string; limit?: number } = {}): Observable<NewsSummary[]> {
    return this.get<NewsSummary[]>(`${API}/news`, filter);
  }

  createTask(task: NewTask): Observable<Task> {
    return this.http
      .post<{ data: Task }>(`${API}/tasks`, task)
      .pipe(map((response) => response.data));
  }

  updateTaskStatus(id: number, status: TaskStatus): Observable<Task> {
    return this.http
      .patch<{ data: Task }>(`${API}/tasks/${id}/status`, { status })
      .pipe(map((response) => response.data));
  }

  private get<T>(
    url: string,
    query: Record<string, string | number | undefined> = {},
  ): Observable<T> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) params = params.set(key, value);
    }
    return this.http.get<{ data: T }>(url, { params }).pipe(map((response) => response.data));
  }
}

/** Mensagem legível para o usuário a partir de um erro da API. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  if (error.status === 0) return 'Não foi possível conectar ao servidor.';
  const body = error.error as { message?: string; errors?: Record<string, string[]> } | null;
  if (body?.errors) return Object.values(body.errors).flat().join(' ');
  return body?.message || fallback;
}
