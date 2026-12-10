# CLAUDE.md — frontend

Angular 22 que consome a API do `backend/`.
As regras gerais e a política de dados estão no `CLAUDE.md` e no `SEGURANCA-DADOS.md` da raiz.

## Comandos

| Para | Comando |
|---|---|
| Servidor de desenvolvimento | `npm start` (http://localhost:4200, com proxy para o backend em `localhost:8000`) |
| Todos os testes | `npx ng test --watch=false` |
| Um arquivo de teste | `npx ng test --watch=false --include=src/app/core/dates.spec.ts` |
| Build | `npx ng build` |
| Formatar | `npx prettier --write src` |

Ao terminar uma tarefa: formate e rode os testes. Se mexeu em template ou rota, rode o build também.

Testes rodam com Vitest e jsdom, pelo builder `@angular/build:unit-test` (sem Karma nem Jasmine).
Os schematics estão com `skipTests`: specs só existem onde há lógica que vale testar (`*.spec.ts` ao lado do código).

## Arquitetura

- Somente componentes **standalone**. Não crie NgModules.
- **Signals** para estado. Não há `zone.js`: não dependa de detecção de mudanças automática.
- Organização: modelos, tipos e serviços em `src/app/core/`, componentes reutilizáveis em `src/app/shared/`,
  telas em `src/app/pages/`. Os templates ficam inline nos componentes.
- HTTP sempre pelo `ApiService` (`core/api.service.ts`), que monta as URLs a partir de `environment.apiUrl`
  (`/api`, relativa: sem host nem porta). Erros da API viram texto com `apiErrorMessage()`.
- Estado compartilhado no `DashboardStore` (`core/dashboard.store.ts`); avisos na tela pelo `ToastService`.
- O `core/json.interceptor.ts` põe `Accept: application/json` em toda chamada, para o Laravel responder erros em JSON.
  Não remova.
- Rotas em `src/app/app.routes.ts`: `data.label` é o nome na barra superior e `data.search` mostra a busca de tarefas.
- Estilos só em `src/styles.css` (global, com as fontes DM Sans e Manrope do `@fontsource`). Siga o visual existente.
- No build de produção, `environment.ts` substitui `environment.development.ts` (`fileReplacements` no `angular.json`).
- Prettier: `printWidth` 100, aspas simples, parser `angular` para `.html`.

## Localização

- `LOCALE_ID` é `pt-BR` (`app.config.ts`) e o `index.html` tem `lang="pt-BR"`.
- Datas são formatadas em `core/dates.ts` com `Intl` em `pt-BR` e o fuso que vem de `GET /api/me`.
  Não há dados de locale do Angular registrados: se for usar pipes como `date` ou `number`, registre
  `@angular/common/locales/pt` antes.

## Git

`frontend/` tem um repositório git próprio (`frontend/.git`), separado do resto do projeto.
Ele será removido quando o projeto for publicado como um repositório único na raiz.
