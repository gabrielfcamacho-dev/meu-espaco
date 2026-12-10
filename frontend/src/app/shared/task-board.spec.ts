import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DashboardStore } from '../core/dashboard.store';
import { Project, Task } from '../core/models';
import { TaskBoard } from './task-board';

const project: Project = {
  id: 1,
  name: 'Painel',
  description: null,
  status: 'active',
  progress: 0,
  color: 'blue',
  team_initials: [],
};
const tasks: Task[] = [
  {
    id: 1,
    title: 'Escrever README',
    status: 'todo',
    due_date: null,
    assignee_initials: null,
    project,
  },
  {
    id: 2,
    title: 'Revisar API',
    status: 'progress',
    due_date: null,
    assignee_initials: null,
    project,
  },
];

describe('TaskBoard', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const store = TestBed.inject(DashboardStore);
    store.tasks.set(tasks);
    const fixture = TestBed.createComponent(TaskBoard);
    fixture.componentRef.setInput('tasks', store.tasks());
    fixture.detectChanges();
    return { store, fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('distribui as tarefas nas colunas com contagem', () => {
    const { element } = setup();
    const counts = [...element.querySelectorAll('.column-count')].map((node) => node.textContent);
    expect(counts).toEqual(['1', '1', '0']);
  });

  it('esconde cartões que não batem com a busca', async () => {
    const { store, fixture, element } = setup();
    store.taskQuery.set('readme');
    fixture.detectChanges();
    await fixture.whenStable();
    const visible = [...element.querySelectorAll<HTMLElement>('.task-card')].filter(
      (card) => !card.hidden,
    );
    expect(visible.map((card) => card.querySelector('p')?.textContent?.trim())).toEqual([
      'Escrever README',
    ]);
  });

  it('soltar um cartão em outra coluna muda o status', () => {
    const { element } = setup();
    const http = TestBed.inject(HttpTestingController);
    const card = element.querySelector('.task-card')!;
    const doneList = element.querySelectorAll('.task-list')[2];
    const dataTransfer = { setData: () => undefined, effectAllowed: '' };
    card.dispatchEvent(Object.assign(new Event('dragstart'), { dataTransfer }));
    doneList.dispatchEvent(new Event('dragover', { cancelable: true }));
    doneList.dispatchEvent(new Event('drop', { cancelable: true }));
    const request = http.expectOne('/api/tasks/1/status');
    expect(request.request.body).toEqual({ status: 'done' });
  });
});
