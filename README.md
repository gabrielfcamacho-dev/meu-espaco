# Meu Espaço — painel pessoal

Tela inicial diária: reúne projetos, tarefas, agenda e resumos de notícias em um só lugar.

| Camada | Tecnologia |
| --- | --- |
| Front-end | **Angular 22** (TypeScript, componentes standalone, signals, sem zone.js), na pasta `frontend/` |
| Back-end | **Laravel 13** (PHP 8.5+), funcionando só como API JSON em `/api`, na pasta `backend/` |
| Banco de dados | **PostgreSQL**, o já instalado na máquina (testado com o 18) |
| Testes | PHPUnit 13 com um banco PostgreSQL só de testes (API) e Vitest (Angular) |
| Execução | Docker, com dois contêineres: nginx serve o front-end e repassa a API para o Apache com o Laravel |
| Localização | Português do Brasil (`pt-BR`), fuso `America/Sao_Paulo` |

## Como as partes se conectam

```
Navegador ──► http://localhost:8765  (contêiner meu-espaco-app: nginx)
               ├─ /, /tasks, /agenda...  → index.html do Angular (rotas resolvidas no navegador)
               ├─ /main-*.js, /media/... → arquivos estáticos do build
               └─ /api/..., /up          → http://127.0.0.1:8766  (contêiner meu-espaco-api: Apache + Laravel)
                                              └─► PostgreSQL da máquina
```

Para o navegador, front-end e API ficam no mesmo endereço, então não há CORS nem configuração de domínio. No desenvolvimento, o `ng serve` (porta 4200) repassa `/api` para o Laravel em `localhost:8000` por proxy.

## Telas

| Rota | Conteúdo |
| --- | --- |
| `/` | Início: resumo do dia, projetos, notícias de ontem, agenda de hoje e tarefas da semana (domingo a sábado) |
| `/projects` | Todos os projetos |
| `/agenda` | Compromissos de hoje e dos próximos sete dias |
| `/tasks` | Quadro Kanban com todas as tarefas |
| `/news` | Resumos de notícias de ontem |

Pela interface só é possível **criar tarefas e movê-las entre colunas**. Projetos, compromissos e notícias, por enquanto, são inseridos direto no banco.

## API

Todas as respostas de sucesso vêm no formato `{ "data": ... }`. Os erros vêm com um campo `message`, em português:

| Status | Quando |
| --- | --- |
| 422 | Dados inválidos. Vem também o campo `errors`, com a lista de problemas por campo |
| 415 | Requisição que altera dados (POST, PATCH) sem `Content-Type: application/json` |
| 404 | Rota ou tarefa inexistente |
| 503 | Banco de dados fora do ar ou sem as tabelas |

| Método e rota | Descrição |
| --- | --- |
| `GET /api/me` | Nome, iniciais, data de hoje e fuso do painel (de `DASHBOARD_USER_NAME` e `APP_TIMEZONE`) |
| `GET /api/projects` | Projetos, por nome |
| `GET /api/tasks` | Tarefas com o projeto: primeiro as a fazer, depois em andamento e concluídas |
| `POST /api/tasks` | Cria uma tarefa: `title`, `project_id`, `status` (`todo`, `progress`, `done`), `due_date` (`Y-m-d`, opcional) |
| `PATCH /api/tasks/{id}/status` | Muda o status: `{ "status": "done" }` |
| `GET /api/agenda?from=&to=` | Compromissos entre duas datas (`Y-m-d`). Sem parâmetros, de hoje até daqui a 7 dias |
| `GET /api/news?date=&limit=` | Resumos de um dia (`Y-m-d`, padrão: ontem). `limit` opcional, de 1 a 100 |
| `GET /up` | Verificação de saúde, usada pelo Docker |

**Segurança.** O painel não tem login e foi feito para uso só na própria máquina. O nginx (porta 8765) e o Apache (porta 8766) escutam apenas em `127.0.0.1`. O CORS está desligado em `backend/config/cors.php`, e as requisições que alteram dados precisam ser em JSON. Com isso, outro site aberto no navegador não consegue ler nem alterar os dados. Não exponha essas portas na rede sem antes adicionar autenticação.

## Rodar com Docker (uso diário)

A configuração fica em `docker/`. São dois contêineres:

| Contêiner | Endereço | O que faz |
| --- | --- | --- |
| `meu-espaco-app` | `127.0.0.1:8765` | nginx com o build do Angular; repassa `/api` e `/up` para a API |
| `meu-espaco-api` | `127.0.0.1:8766` | Apache com o Laravel; lê o `backend/.env` |

Eles usam o PostgreSQL da própria máquina, configurado no `backend/.env`, e não criam outro banco. Para alcançar o banco em `localhost`, usam a rede do host (`network_mode: host`). Essa configuração vale só para Linux.

Todos os comandos são rodados **na raiz do projeto**:

```bash
docker compose -f docker/compose.yaml up -d --build   # compila o Angular, monta as duas imagens e sobe
```

Abra <http://localhost:8765>.

| Tarefa | Comando |
| --- | --- |
| Ver estado e saúde | `docker compose -f docker/compose.yaml ps` (a coluna STATUS mostra `healthy`) |
| Ver logs do nginx | `docker compose -f docker/compose.yaml logs -f web` |
| Ver logs do Apache | `docker compose -f docker/compose.yaml logs -f api` |
| Ver o log do Laravel | `docker compose -f docker/compose.yaml exec api tail -f storage/logs/laravel.log` |
| Parar | `docker compose -f docker/compose.yaml down` |
| Aplicar mudanças no código | `docker compose -f docker/compose.yaml up -d --build` |
| Reconstruir só a API ou só o front-end | `docker compose -f docker/compose.yaml up -d --build api` (ou `web`) |

O código fica **dentro das imagens**, com OPcache sem revalidação de arquivos. Por isso, mudanças no PHP ou no Angular só aparecem depois de reconstruir. Os arquivos do Angular têm um hash no nome, e o `index.html` é sempre revalidado: depois de um build, um F5 já carrega a versão nova. O log do Laravel fica no volume `api-logs` e se mantém entre os builds.

### Modo de desenvolvimento no Docker (código ao vivo)

Para ver as mudanças sem reconstruir as imagens, suba com o arquivo extra `docker/compose.dev.yaml`:

```bash
docker compose -f docker/compose.yaml -f docker/compose.dev.yaml up -d
```

Os endereços são os mesmos (8765 e 8766), mas o código vem direto das pastas, por volumes:

- **api:** monta `backend/` e o OPcache relê os arquivos alterados. Mudanças no PHP valem na próxima requisição.
- **web:** troca o nginx pelo `ng serve`, que recompila e recarrega o navegador a cada alteração no Angular. O proxy para a API fica em `frontend/proxy.docker.json`.

Use só em desenvolvimento. Esse modo usa o `vendor/` e o `node_modules/` da sua máquina: rode `composer install` e `npm ci` antes da primeira vez e reinicie os contêineres depois de instalar dependências. Mudanças no `backend/.env` pedem `up -d --force-recreate api`. Para voltar ao modo normal, rode o `up -d --build` só com o `compose.yaml`.

> As tabelas já existem no banco e as migrations do projeto já constam como aplicadas. Quando houver uma migration nova, faça backup do banco e aplique-a dentro do contêiner `api` com o comando `migrate --force` do Artisan.

## Desenvolvimento

### Primeira vez

```bash
cd backend
composer install
cp .env.example .env            # preencha DB_* e DASHBOARD_USER_NAME
php artisan key:generate        # só para um .env novo; não rode se o .env já tiver APP_KEY

cd ../frontend
npm ci
```

**Não versione nem compartilhe o `.env`.**

### Dia a dia: API e front-end com recarga automática

Em dois terminais:

```bash
cd backend && php artisan serve       # API em http://localhost:8000
cd frontend && npm start              # http://localhost:4200, recarrega a cada alteração
```

O arquivo `frontend/proxy.conf.json` repassa `/api` para `http://localhost:8000`. As alterações no Angular aparecem na hora, e os dados são os reais do banco. Os contêineres podem continuar rodando ao mesmo tempo: eles usam outras portas (8765 e 8766).

Para popular **um banco vazio de desenvolvimento** com dados fictícios, rode `php artisan db:seed` dentro de `backend/`. O seed não faz nada se já houver projetos cadastrados, mas mesmo assim **não o rode no banco com os seus dados reais**.

## Testes

```bash
# Angular (Vitest)
cd frontend && npx ng test --watch=false

# API (PHPUnit)
cd backend && php artisan test
```

Os testes da API usam um banco PostgreSQL separado, o `meu_espaco_test`, definido no `phpunit.xml`. O usuário e a senha vêm do `backend/.env`. A cada teste as tabelas desse banco são apagadas e recriadas, por isso ele não pode ser o banco com os seus dados. Crie-o uma vez:

```bash
createdb -h localhost -U postgres meu_espaco_test
```

Como proteção, os testes se recusam a rodar se o banco configurado não for PostgreSQL ou se o nome dele não terminar em `_test` (veja `backend/tests/TestCase.php`).

> Os testes da API (`backend/tests/Feature/Api/`) montam as tabelas no `meu_espaco_test` a partir das migrations.

## Estrutura

```
backend/                          API Laravel
  app/Http/Controllers/Api/       controllers da API (um por recurso)
  app/Http/Resources/             formato JSON de cada recurso
  app/Http/Middleware/            EnsureJsonRequest (exige JSON nas escritas)
  app/Models/                     Project, Task, AgendaEvent, NewsSummary
  routes/api.php                  rotas /api
  database/migrations/            tabelas do painel (já aplicadas no banco)
  lang/pt_BR/, lang/pt_BR.json    mensagens de validação em português
  tests/Feature/Api/              testes da API

frontend/src/app/                 Angular
  core/                           modelos, ApiService, DashboardStore (estado), datas, rótulos
  shared/                         barra lateral, listas, quadro de tarefas, janela "Nova tarefa"
  pages/                          Início, Projetos, Agenda, Tarefas, Notícias
  app.ts / app.routes.ts          estrutura da tela, barra superior e rotas
frontend/src/styles.css           visual do painel (CSS global)

docker/
  compose.yaml                    os dois contêineres
  compose.dev.yaml                modo de desenvolvimento (volumes com o código)
  api/                            Dockerfile, Apache e php.ini da API (php.dev.ini no modo de desenvolvimento)
  web/                            Dockerfile (compila o Angular) e nginx.conf

CLAUDE.md, SEGURANCA-DADOS.md     regras para assistentes de IA (inclui a política LGPD)
```

## Tabelas

| Tabela | Conteúdo |
| --- | --- |
| `projects` | nome, descrição, status (`active`, `review`, `planning`), progresso de 0 a 100, cor (`violet`, `orange`, `green`, `blue`) |
| `tasks` | título, projeto, status (`todo`, `progress`, `done`), prazo |
| `agenda_events` | título, início e fim (com fuso horário), local, categoria (`work`, `personal`), projeto opcional |
| `news_summaries` | título, resumo, categoria, fonte, minutos de leitura, data, URL |

## Situação atual

- Este projeto substituiu a versão anterior do painel. O banco é o mesmo e não foi alterado pela migração.
- As migrations de `backend/database/migrations/` foram reconstruídas a partir da estrutura do banco, com os mesmos nomes já registrados nele: o banco as considera aplicadas e nada é recriado.

## Atualizar dependências

```bash
cd backend && composer update && composer audit                    # PHP
cd ../frontend && npx ng update && npm audit                       # Angular
cd .. && docker compose -f docker/compose.yaml up -d --build
```
