import { Routes } from '@angular/router';
import { AgendaPage } from './pages/agenda';
import { Home } from './pages/home';
import { NewsPage } from './pages/news';
import { ProjectsPage } from './pages/projects';
import { TasksPage } from './pages/tasks';

/** data.label: nome na barra superior; data.search: mostra a busca de tarefas. */
export const routes: Routes = [
  {
    path: '',
    component: Home,
    title: 'Início — Meu Espaço',
    data: { label: 'Início', search: true },
  },
  {
    path: 'projects',
    component: ProjectsPage,
    title: 'Projetos — Meu Espaço',
    data: { label: 'Projetos' },
  },
  {
    path: 'agenda',
    component: AgendaPage,
    title: 'Agenda — Meu Espaço',
    data: { label: 'Agenda' },
  },
  {
    path: 'tasks',
    component: TasksPage,
    title: 'Tarefas — Meu Espaço',
    data: { label: 'Tarefas', search: true },
  },
  {
    path: 'news',
    component: NewsPage,
    title: 'Notícias — Meu Espaço',
    data: { label: 'Notícias' },
  },
  { path: '**', redirectTo: '' },
];
