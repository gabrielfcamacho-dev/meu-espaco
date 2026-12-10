import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DashboardStore } from './dashboard.store';
import { Profile, Project, Task } from './models';
import { ToastService } from './toast.service';

const profile: Profile = {
  name: 'Ana Lima',
  first_name: 'Ana',
  initials: 'AL',
  today: '2026-12-09',
  timezone: 'America/Sao_Paulo',
};
const project: Project = {
  id: 1,
  name: 'P',
  description: null,
  status: 'active',
  progress: 0,
  color: 'blue',
  team_initials: [],
};
const task = (id: number, due_date: string | null, status: Task['status'] = 'todo'): Task => ({
  id,
  title: `T${id}`,
  status,
  due_date,
  assignee_initials: null,
  project,
});

describe('DashboardStore', () => {
  let store: DashboardStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(DashboardStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function load(tasks: Task[]): void {
    store.load();
    http.expectOne('/api/me').flush({ data: profile });
    http.expectOne('/api/projects').flush({ data: [project] });
    http.expectOne('/api/tasks').flush({ data: tasks });
  }

  it('carrega perfil, projetos e tarefas', () => {
    load([task(1, null)]);
    expect(store.status()).toBe('ready');
    expect(store.initials()).toBe('AL');
    expect(store.tasks().length).toBe(1);
  });

  it('mostra erro quando a API falha', () => {
    store.load();
    http.expectOne('/api/projects').flush({ data: [] });
    http.expectOne('/api/tasks').flush({ data: [] });
    http
      .expectOne('/api/me')
      .flush({ message: 'Banco fora do ar' }, { status: 503, statusText: 'Unavailable' });
    expect(store.status()).toBe('error');
    expect(store.error()).toBe('Banco fora do ar');
  });

  it('filtra as tarefas da semana (domingo a sábado) e as sem prazo', () => {
    load([
      task(1, null),
      task(2, '2026-12-06'),
      task(3, '2026-12-12'),
      task(4, '2026-12-13'),
      task(5, '2026-12-05'),
    ]);
    expect(store.weekTasks().map((item) => item.id)).toEqual([1, 2, 3]);
  });

  it('move a tarefa na hora e mantém se o servidor aceitar', async () => {
    load([task(1, null), task(2, null)]);
    const moving = store.moveTask(2, 'done');
    expect(store.tasks().find((item) => item.id === 2)?.status).toBe('done');
    http
      .expectOne({ method: 'PATCH', url: '/api/tasks/2/status' })
      .flush({ data: task(2, null, 'done') });
    await moving;
    expect(store.tasks().find((item) => item.id === 2)?.status).toBe('done');
  });

  it('desfaz só a tarefa recusada pelo servidor', async () => {
    load([task(1, null), task(2, null)]);
    const toast = TestBed.inject(ToastService);
    const first = store.moveTask(1, 'progress');
    const second = store.moveTask(2, 'done');
    http
      .expectOne('/api/tasks/1/status')
      .flush({ message: 'Erro' }, { status: 500, statusText: 'Error' });
    http.expectOne('/api/tasks/2/status').flush({ data: task(2, null, 'done') });
    await Promise.all([first, second]);
    expect(store.tasks().find((item) => item.id === 1)?.status).toBe('todo');
    expect(store.tasks().find((item) => item.id === 2)?.status).toBe('done');
    expect(toast.isError()).toBe(true);
  });

  it('cria tarefa e coloca no topo da lista', async () => {
    load([task(1, null)]);
    const creating = store.createTask({
      title: 'Nova',
      project_id: 1,
      status: 'todo',
      due_date: null,
    });
    const request = http.expectOne({ method: 'POST', url: '/api/tasks' });
    expect(request.request.body).toEqual({
      title: 'Nova',
      project_id: 1,
      status: 'todo',
      due_date: null,
    });
    request.flush({ data: { ...task(9, null), title: 'Nova' } });
    expect(await creating).toBe(true);
    expect(store.tasks()[0].title).toBe('Nova');
  });

  it('não abre a janela de nova tarefa sem projetos', () => {
    store.openNewTask('todo');
    expect(store.newTaskStatus()).toBeNull();
    expect(TestBed.inject(ToastService).message()).toContain('Cadastre um projeto');
  });
});
