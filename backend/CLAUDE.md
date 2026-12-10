# CLAUDE.md — backend

Laravel 13 (PHP 8.5) servindo só uma API JSON (`/api`) para o `frontend/`, com PostgreSQL.
As regras gerais e a política de dados estão no `CLAUDE.md` e no `SEGURANCA-DADOS.md` da raiz.

## Comandos

| Para | Comando |
|---|---|
| Servidor de desenvolvimento | `php artisan serve` (porta 8000, usada pelo proxy do frontend) |
| Todos os testes | `php artisan test` |
| Um teste | `php artisan test --filter=NomeDoTeste` ou `php artisan test tests/Feature/Api/TaskApiTest.php` |
| Formatar PHP | `vendor/bin/pint` |
| Listar rotas da API | `php artisan route:list --path=api` |

Ao terminar uma tarefa: `vendor/bin/pint` e `php artisan test`.

## Banco de dados: só PostgreSQL

- O único banco é o **PostgreSQL**. Não use nem configure SQLite, MySQL, MariaDB, SQL Server ou Redis, nem em testes
  (`config/database.php` só tem a conexão `pgsql`).
- O banco do `.env` tem os **dados reais**. NUNCA rode `db:seed`, `db:wipe`, `migrate` (de
  nenhum tipo, exceto `--pretend`) nem `tinker` sem eu pedir explicitamente.
- **Migrations:** as 7 de `database/migrations/` foram reconstruídas a partir da estrutura do banco real, com os
  mesmos nomes registrados na tabela `migrations`. Por isso o banco real as considera aplicadas
  (`php artisan migrate --pretend` → "Nothing to migrate"). **Não edite essas migrations:** mudança no banco é sempre
  uma migration nova, e quem aplica no banco real é o usuário.
- Os testes usam o banco **`meu_espaco_test`** (fixado no `phpunit.xml` com `force="true"`) e `RefreshDatabase`.
  O `tests/TestCase.php` recusa rodar se o banco não for PostgreSQL terminado em `_test`. Não remova essa trava nem
  mude o banco de testes. O `RefreshDatabase` monta as tabelas a partir das
  migrations; o `LocalizacaoTest` não usa banco.
- Use recursos do PostgreSQL à vontade (`timestampTz`, `json`).
- O `DatabaseSeeder` tem só dados fictícios e é para um banco vazio de desenvolvimento, nunca para o banco real.

### Tabelas (já existentes no banco)

| Tabela | Colunas e valores permitidos |
| --- | --- |
| `projects` | `name` (único), `description`, `status` (`active`, `review`, `planning`), `progress` (0–100), `color` (`violet`, `orange`, `green`, `blue`), `team_initials` (json) |
| `tasks` | `project_id`, `title`, `status` (`todo`, `progress`, `done`), `due_date` (opcional), `assignee_initials` |
| `agenda_events` | `title`, `starts_at`/`ends_at` (timestampTz), `location`, `category` (`work`, `personal`), `project_id` (opcional), `attendee_initials` (json) |
| `news_summaries` | `title`, `summary`, `category`, `source`, `reading_minutes`, `published_at` (date), `url` |

## Localização

- `pt_BR` e `America/Sao_Paulo` são os padrões em `config/app.php` e são fixados nos testes pelo `phpunit.xml`.
  A sessão do PostgreSQL também usa esse fuso (`timezone` em `config/database.php`).
- Mensagens de validação em `lang/pt_BR/`. Nomes legíveis dos campos da API ficam em `attributes`, no
  `lang/pt_BR/validation.php`: ao criar um campo novo, adicione o nome dele lá.

## API

- Toda resposta de sucesso é `{ "data": ... }`, montada com as classes de `app/Http/Resources/`.
- Erros:
  - validação → **422** com `message` e `errors`;
  - escrita sem `Content-Type: application/json` → **415** (middleware `EnsureJsonRequest`, aplicado ao grupo `api`);
  - erro de banco (`QueryException`) → **503** com `message` (`bootstrap/app.php`);
  - rota inexistente → 404 em JSON.
- Não remova o `EnsureJsonRequest`: com o CORS desligado (`config/cors.php`), ele é a proteção contra escrita vinda
  de outro site.
- Recurso novo: controller em `app/Http/Controllers/Api/`, Resource, rota em `routes/api.php` e teste em
  `tests/Feature/Api/` (um arquivo por recurso).
- `routes/web.php` fica vazio: as telas são do Angular, servidas pelo contêiner `web` (`docker/web/`) ou pelo `ng serve`.

### Rotas

| Rota | Comportamento |
| --- | --- |
| `GET /api/me` | Nome, iniciais, data de hoje e fuso (`DASHBOARD_USER_NAME`, `APP_TIMEZONE`) |
| `GET /api/projects` | Projetos por nome |
| `GET /api/tasks` | Tarefas com projeto; ordem `todo`, `progress`, `done`, depois prazo |
| `POST /api/tasks` | `title`, `project_id`, `status`, `due_date` opcional (`Y-m-d`) → 201 |
| `PATCH /api/tasks/{id}/status` | `{ "status": "done" }` |
| `GET /api/agenda?from=&to=` | Entre datas `Y-m-d` (inclusive); padrão: hoje + 7 dias |
| `GET /api/news?date=&limit=` | Resumos de um dia (padrão: ontem); `limit` de 1 a 100 |
