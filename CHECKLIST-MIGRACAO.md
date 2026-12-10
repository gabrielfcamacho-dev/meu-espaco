# Checklist: migração do `legado/` para `backend/` + `frontend/`

O banco PostgreSQL é o mesmo do legado e **não é modificado** em nenhuma etapa.
Publicar no GitHub fica fora deste checklist (veja "Próxima etapa").

## Fase 1: backend

- [x] `backend/.env` copiado integralmente do `legado/.env` (**feito pelo usuário**)
- [x] `composer.json` alinhado com o legado (`php ^8.5`, `phpunit ^13.5`)
- [x] Localização: `config/app.php` e `.env.example` em `pt_BR` / `America/Sao_Paulo`
- [x] Traduções `lang/pt_BR/` (validação em português)
- [x] `config/dashboard.php` e `config/cors.php` (CORS desligado)
- [x] Models: `Project`, `Task`, `AgendaEvent`, `NewsSummary`
- [x] Resources, controllers da API, `EnsureJsonRequest`, `routes/api.php`
- [x] `bootstrap/app.php`: rota `api`, middleware e erro de banco → 503
- [x] `routes/web.php` sem lógica; esqueleto não usado removido (welcome, Vite/Tailwind)
- [x] Testes copiados: `TestCase` com trava `_test`, `tests/Feature/Api/*`, `phpunit.xml` → `meu_espaco_test`
- [x] `backend/CLAUDE.md` e `backend/AGENTS.md` atualizados
- [x] `vendor/bin/pint` e testes que não usam banco passando

## Fase 2: frontend

- [x] Fontes (`@fontsource/dm-sans`, `@fontsource/manrope`)
- [x] `src/app/core/`, `src/app/shared/`, `src/app/pages/`
- [x] `app.ts`, `app.routes.ts`, `app.config.ts` (interceptor, `LOCALE_ID` pt-BR), `styles.css`, `index.html`
- [x] `angular.json` conferido com o do legado
- [x] `frontend/CLAUDE.md` atualizado
- [x] Prettier, `ng test` e `ng build` passando

## Fase 3: Docker (`docker/` na raiz)

- [x] `docker/compose.yaml` (serviços `api` e `web`)
- [x] `docker/api/` (Dockerfile, ignore, php.ini, ports.conf, vhost na porta 8766)
- [x] `docker/web/` (Dockerfile, ignore, nginx.conf na porta 8765)
- [x] Comandos de Docker documentados no `CLAUDE.md`

## Fase 4: fazer tudo rodar

- [ ] Desenvolvimento: `php artisan serve` + `npm start`, as 5 telas funcionando
- [x] Contêiner do legado parado (**usuário**)
- [x] Docker novo no ar, os dois contêineres `healthy` (**usuário**)
- [ ] Em `http://127.0.0.1:8765`: telas, criar tarefa, mover tarefa (**usuário**, dados reais)
- [x] F5 numa rota interna (`/tasks`, `/agenda` → 200)
- [x] API: POST sem JSON → 415; rota inexistente → 404 em JSON; validação → 422 em português
- [ ] Rebuild da `api` com o resumo de validação traduzido (`lang/pt_BR.json`)
- [ ] ~~Lista do que ficou inacabado no legado~~ (a pasta foi apagada antes; levantar com o usuário, se necessário)

## Fase 5: excluir o legado (quando o usuário decidir)

- [ ] Contêiner, imagem e volume do legado removidos (**usuário**)
- [x] Pasta `legado/` apagada (**usuário**) e referências removidas dos `CLAUDE.md`, `README.md` e `docker/`

## Fase 6: preparar e publicar no git

- [x] `README.md` na raiz
- [x] `git init` na raiz, branch `main` (**usuário**)
- [x] `.gitignore` único na raiz (segredos, dumps de banco, dependências, builds, logs, editores)
- [x] `frontend/.git` antigo removido (backup fora do projeto)
- [x] Caminho do hook relativo (`$CLAUDE_PROJECT_DIR`) nos três `.claude/settings.json`
- [x] Conferência dos arquivos do commit: nenhum `.env`, dump, log, dependência ou dado pessoal
- [x] Estrutura das 12 tabelas lida com `db:table` (sem dados)
- [x] Migrations reconstruídas (7) com os mesmos nomes; `migrate --pretend` → "Nothing to migrate"
- [x] Estrutura idêntica entre banco real e `meu_espaco_test` (colunas, tipos, padrões, índices, chaves)
- [ ] Restrições `CHECK` conferidas (SQL rodado pelo **usuário**; o `db:table` não as mostra)
- [x] Testes passando: 60 testes, 211 asserções
- [ ] Primeiro commit
- [ ] Repositório privado vazio criado no GitHub (**usuário**), `remote` configurado e `push`
