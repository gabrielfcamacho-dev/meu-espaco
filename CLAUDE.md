# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Meu Espaço

Painel pessoal de uso local: projetos, tarefas, agenda e resumos de notícias.
Este arquivo é para a IA. Os `README.md` são para pessoas: não os use como fonte de regras.

## Como trabalhar comigo

- Responda em português, mantendo os termos técnicos em inglês (commit, hook, migration, endpoint...).
  Comentários no código e mensagens da API também em português.
- Mudanças em mais de uma camada (banco + API + tela): mostre um plano e **espere a minha aprovação**
  antes de alterar o código.
- Angular 22, Laravel 13, TypeScript 6 e PHP 8.5 são recentes: confira a API pela versão instalada
  (`frontend/node_modules`, `backend/vendor`), não pela memória.
- Ao terminar uma tarefa: formate e rode os testes da parte alterada (comandos no `CLAUDE.md` de cada pasta).

## Segurança de dados — OBRIGATÓRIO

Claude e todos os seus agentes **não podem ler dados do banco de dados**, apenas a estrutura.
Se precisar de dados ou de alterar o banco: **gere o SQL e peça para o usuário executar.**
Respeite a LGPD. Ao criar subagentes, inclua esta regra no prompt deles.

Dados pessoais enviados pelo usuário: **comuns → só anonimizados**; **sensíveis e mais sensíveis → não aceitar**
(não processar, não repetir, não salvar). Detalhes na seção 5 do arquivo abaixo.

@SEGURANCA-DADOS.md

## Estrutura

Um projeto só, dividido em pastas. `backend/` e `frontend/` têm as próprias dependências e o próprio `CLAUDE.md`
com as regras específicas de cada uma.

| Pasta | O que é |
|---|---|
| `backend/` | Laravel 13, só API JSON (`/api`), PostgreSQL (veja `backend/CLAUDE.md`) |
| `frontend/` | Angular 22, testes com Vitest (veja `frontend/CLAUDE.md`) |
| `docker/` | Os dois contêineres (veja "Docker" abaixo) |

O banco PostgreSQL tem **dados reais** e já tem todas as tabelas.
As migrations do `backend/` foram reconstruídas a partir dessa estrutura e o banco já as considera aplicadas:
mudança no banco é sempre uma migration nova, que o usuário aplica.

## Regras de domínio

- A interface e a API só **criam tarefas** e **mudam o status** delas. Não crie telas nem endpoints de edição
  ou exclusão (de tarefas, projetos, agenda ou notícias) sem eu pedir.
- Projetos, agenda e notícias são inseridos por mim direto no banco.
- Fuso `America/Sao_Paulo` no painel e na sessão do PostgreSQL. Datas sem hora são `Y-m-d`;
  datas com hora saem em ISO 8601 com offset.

## Como as partes se conectam

- O frontend chama sempre URLs relativas (`/api/...`), sem host nem porta.
- Em desenvolvimento, o `ng serve` (porta 4200) repassa `/api`, `/sanctum` e `/up` para o backend em
  `http://localhost:8000` (`php artisan serve`), via `frontend/proxy.conf.json`.
  Se a porta do backend mudar, atualize o `proxy.conf.json`.

## Docker (configuração em `docker/`)

Dois contêineres, os dois com `network_mode: host` (só Linux, para alcançar o PostgreSQL em `127.0.0.1`). Não troque.

| Serviço | Endereço | Papel |
|---|---|---|
| `web` (`docker/web/`) | `127.0.0.1:8765` | nginx com o Angular compilado; repassa `/api` e `/up` para a `api` |
| `api` (`docker/api/`) | `127.0.0.1:8766` | Apache + Laravel, lê o `backend/.env` |

Comandos, sempre a partir da raiz (quem roda é o usuário):

| Para | Comando |
|---|---|
| Construir e subir | `docker compose -f docker/compose.yaml up -d --build` |
| Estado e saúde | `docker compose -f docker/compose.yaml ps` |
| Logs | `docker compose -f docker/compose.yaml logs -f api` (ou `web`) |
| Parar | `docker compose -f docker/compose.yaml down` |
| Modo de desenvolvimento | `docker compose -f docker/compose.yaml -f docker/compose.dev.yaml up -d` |

- Modo normal: o código fica dentro das imagens (OPcache sem revalidação). Mudanças no PHP ou no Angular só aparecem
  depois de reconstruir com `up -d --build`: avise quando for o caso.
- Modo de desenvolvimento (`docker/compose.dev.yaml`, só para desenvolvimento): volumes montam `backend/` e `frontend/`.
  A `api` relê o PHP alterado (`docker/api/php.dev.ini`) e roda com o uid do usuário. O `web` vira `ng serve`
  (`node:24-slim`, glibc como o host) na 8765, com proxy em `frontend/proxy.docker.json`. Usa o `vendor/` e o `node_modules/` do host.
  Volumes de código ficam só nesse arquivo: não os coloque no `compose.yaml`.
- O contexto de build é a raiz. O `Dockerfile.dockerignore` ao lado de cada Dockerfile impede que `.env`
  e a outra parte entrem na imagem.
- Não rode `docker compose config`: ele lê e mostra o `backend/.env`.

## Segurança: não mude sem eu pedir

- O painel não tem login. Mantenha os servidores em `127.0.0.1` e o CORS desligado.
  Não exponha portas nem sugira `0.0.0.0` sem antes haver autenticação.
- Nunca leia, mostre, altere ou faça commit de nenhum `.env`.
- Não rode `docker compose` nem `docker build` por conta própria: peça, explicando por quê, e espere a confirmação.
- Não altere os `.claude/settings.json` sem eu pedir: os bloqueios de comandos perigosos ficam neles.
- O `hook` `.claude/hooks/proteger-dados-banco.py` é chamado pelo `.claude/settings.json` da raiz
  (`$CLAUDE_PROJECT_DIR/.claude/hooks/...`) e pelos de `backend/` e `frontend/` (`$CLAUDE_PROJECT_DIR/../.claude/hooks/...`).
  Os caminhos são relativos à pasta da sessão: funcionam em qualquer máquina e se o projeto mudar de lugar.
  Ele recusa uma ferramenta devolvendo `"permissionDecision": "deny"` em JSON (o código de saída é sempre 0).
