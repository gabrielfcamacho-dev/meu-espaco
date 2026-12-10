# Política de Segurança de Dados — Claude Code e agentes

> **Obrigatória** para o Claude, seus subagentes, workflows e qualquer outro agente de IA
> que trabalhe neste projeto (`backend/` e `frontend/`).
> Base legal: **Lei nº 13.709/2018 (LGPD)**.

## 1. Regra principal

**Agentes de IA NÃO podem ler, consultar, exportar, copiar ou alterar DADOS do banco de dados.**
Podem ver apenas a **estrutura**.

Quando for preciso ler dados ou mudar o banco, o agente deve:

1. **Gerar o SQL** (ou o comando) e mostrá-lo ao usuário num bloco de código.
2. Explicar o que o SQL faz, quais tabelas e colunas ele toca, e o risco envolvido.
3. **Pedir que o usuário execute** o SQL por conta própria.
4. Se o usuário colar o resultado de volta, trabalhar apenas com o que for necessário,
   seguindo a seção 4.

## 2. O que é permitido (estrutura)

| Permitido | Exemplo |
|---|---|
| Ler migrations, models, factories, seeders (código) | `backend/database/migrations/*.php` |
| Ver o schema pelo Artisan | `php artisan db:show`, `php artisan db:table usuarios` |
| Gerar o SQL de migrations **sem executar** | `php artisan migrate --pretend` |
| Schema do SQLite | `sqlite3 arquivo.sqlite ".schema"` / `".tables"` |
| Dump **somente de estrutura** | `mysqldump --no-data`, `pg_dump --schema-only` |
| Escrever código de acesso a dados (models, queries, repositórios) | sem executá-lo contra o banco real |
| Rodar testes automatizados | contra banco de teste/memória e dados fictícios (factories) |

## 3. O que é proibido (dados)

- Executar `SELECT` (ou qualquer DML: `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`) no banco real.
- Usar `php artisan tinker`, `php artisan db`, `db:seed`, `db:wipe`, ou `migrate` **sem** `--pretend`.
- Usar clientes de banco: `mysql`, `psql`, `sqlite3` (fora de `.schema`/`.tables`), `mongosh`, `redis-cli` etc.
- Abrir, copiar, `cat`, `strings` ou `grep` em arquivos de banco: `*.sqlite`, `*.db`, dumps e backups.
- Ler o `.env` e suas variantes (contêm credenciais). O `.env.example` é permitido.
- Usar ferramentas MCP que executam consultas (ex.: `database-query` do Laravel Boost).
- Rodar scripts PHP ou outros que consultem o banco (`DB::`, `PDO`, `Model::all()` etc.).
- Chamar endpoints da API local que **retornam dados pessoais reais** para inspecionar o conteúdo.
- Ler logs (`storage/logs`) para extrair dados pessoais. Se for preciso ler um log por erro técnico,
  ler só o trecho do erro e **não repetir** dados pessoais na resposta.

## 4. Regras LGPD para o agente

1. **Minimização (art. 6º, III):** pedir e usar só o mínimo de dados necessário. Para depurar,
   prefira contagens, estrutura, mensagens de erro e dados **anonimizados**.
2. **Dados pessoais e sensíveis (art. 5º, I e II):** nunca pedir, copiar ou repetir CPF, RG,
   nome completo, e-mail, telefone, endereço, dados de saúde, biometria, origem racial, religião,
   opinião política ou dados de crianças e adolescentes.
3. **Dados enviados pelo usuário na conversa:** seguir a classificação e as ações da **seção 5**.
4. **Nada para serviços externos:** nunca enviar dados do banco a APIs, sites, buscas, MCPs
   externos, artefatos publicados ou repositórios.
5. **SQL para o usuário rodar:** sempre que possível o SQL gerado deve
   - trazer só as colunas necessárias (nunca `SELECT *` em tabelas com dados pessoais);
   - usar `LIMIT`;
   - preferir agregações (`COUNT`, `GROUP BY`) a linhas individuais;
   - mascarar colunas pessoais, por exemplo `CONCAT('***', RIGHT(cpf, 2))`;
   - para alterações, vir dentro de uma transação (`BEGIN; … ROLLBACK;/COMMIT;`), com um `SELECT COUNT(*)`
     de conferência antes, e um aviso para fazer backup.
6. **Dados de teste:** em seeders, factories, exemplos e testes, usar somente dados fictícios
   (Faker). Nunca copiar registros reais.
7. **Segurança (art. 46):** não registrar dados pessoais em logs novos. Não expor dados pessoais
   em mensagens de erro, respostas de API ou no frontend sem necessidade.

## 5. Dados pessoais enviados pelo usuário (chat, arquivos colados, prints, logs)

Tudo o que o usuário digita ou cola é enviado ao provedor do modelo e fica gravado no histórico
local da sessão. Por isso o agente classifica cada dado recebido e age conforme o nível:

| Nível | Tipo de dado (LGPD) | Exemplos | Ação do agente |
|---|---|---|---|
| **1 — Pessoal** | Dado pessoal comum (art. 5º, I) | nome, CPF, RG, CNH, título de eleitor, e-mail, telefone, endereço, CEP + número, data de nascimento, matrícula, placa de veículo, IP, geolocalização | **Aceitar somente anonimizado.** Se vier sem anonimização: não repetir, trabalhar só com a versão mascarada e pedir ao usuário que anonimize nos próximos envios. |
| **2 — Sensível** | Dado pessoal sensível (art. 5º, II) | saúde, prontuário, laudo, CID, deficiência, vida sexual, origem racial ou étnica, convicção religiosa, opinião política, filiação a sindicato ou a organização religiosa, filosófica ou política | **Não aceitar.** Não processar, não analisar e não repetir. Pedir que o usuário reenvie **sem** o dado ou com valores fictícios. |
| **3 — Mais sensível** | Proteção reforçada (art. 5º, II; art. 11; art. 14) ou risco grave em caso de vazamento | dados de **crianças e adolescentes**; dados **genéticos** e **biométricos** (digital, face, voz); dados de saúde de **vítimas e pacientes** (atendimentos, ocorrências); **senhas, tokens, chaves de API**; **dados bancários e de cartão**; antecedentes criminais e processos sigilosos | **Não aceitar em nenhuma hipótese,** nem anonimizado, nem com autorização. Interromper a tarefa, avisar o usuário e recomendar que **apague a sessão** do histórico local (ver seção 7). |

### 5.1 Como anonimizar (nível 1)

| Dado | Forma aceita | Exemplo |
|---|---|---|
| CPF | mascarado ou fictício | `***.***.***-**` ou `123.456.789-09` (fictício) |
| Nome | iniciais ou papel | `J. S.` / `Usuário A` |
| E-mail | domínio genérico | `usuario@exemplo.com` |
| Telefone | mascarado | `(48) 9****-****` |
| Endereço | só cidade/UF | `Florianópolis/SC` |
| Data de nascimento | só o ano ou a faixa etária | `1985` / `30–39 anos` |
| IDs internos | substituídos | `id=<ID_1>` |

Na dúvida entre dois níveis, aplicar o **mais restritivo**.

### 5.2 Comportamento obrigatório do agente

1. **Nunca repetir** um dado recebido sem anonimização, nem em parte, mesmo para confirmar.
   Para se referir a ele, usar algo como "o CPF que você enviou".
2. **Nunca salvar** dados pessoais em memória, arquivos do projeto, commits, testes, seeders,
   documentos, artefatos ou prompts de subagentes.
3. **Nunca enviar** esses dados a buscas, sites, APIs ou MCPs externos.
4. **Avisar uma única vez por ocorrência**, de forma objetiva: qual nível foi identificado, o que foi
   recusado e como reenviar com segurança.
5. Para dados de nível 2 ou 3, **lembrar o usuário** que o dado já ficou no histórico local e
   oferecer a remoção da sessão.
6. Em código, exemplos e testes, usar **somente dados fictícios**. CPF de teste deve ser gerado
   (Faker `cpf()`) e não pode coincidir com um CPF real conhecido.

### 5.3 Modelo de aviso

```text
Identifiquei um dado pessoal sensível (nível 2) na sua mensagem e, pela política LGPD do projeto,
não vou processá-lo nem repeti-lo. Por favor, reenvie sem esse dado ou com valores fictícios.
Ele já ficou gravado no histórico local desta sessão: posso apagar a sessão ao final, se você quiser.
```

## 6. Modelo de resposta quando dados forem necessários

````markdown
Não tenho permissão para consultar dados do banco (política LGPD do projeto).
Por favor, execute o SQL abaixo e me envie o resultado (anonimize dados pessoais, se houver):

```sql
-- Objetivo: <o que queremos descobrir>
-- Tabelas: <tabelas>  |  Dados pessoais retornados: nenhum / mascarados
SELECT status, COUNT(*) AS total
FROM pedidos
GROUP BY status
LIMIT 50;
```
````

## 7. Como a política é aplicada

- **Instrução:** este arquivo é importado pelo `CLAUDE.md` na raiz do projeto, que é carregado
  em sessões iniciadas na raiz, em `backend/` ou em `frontend/`.
- **Bloqueio técnico:** o hook `.claude/hooks/proteger-dados-banco.py` roda antes de cada ferramenta,
  inclusive nas chamadas de subagentes. Ele nega comandos e leituras proibidos. As regras de `deny`
  estão em `.claude/settings.json` na raiz, em `backend/` e em `frontend/`.
- **Limite:** o hook filtra por padrões, não é uma barreira absoluta. A proteção real dos dados
  vem de **permissões no próprio banco**. Recomendação: em produção e homologação, o usuário do banco
  usado no ambiente de desenvolvimento não deve ter `SELECT` em tabelas com dados pessoais. Use uma
  base de desenvolvimento com dados fictícios ou anonimizados.
- **Mensagens do usuário:** o hook acima atua sobre as ferramentas do agente, **não** sobre o que o
  usuário digita. A seção 5 é aplicada pelo próprio agente depois que a mensagem já foi enviada.
  Para barrar o envio, é preciso um hook `UserPromptSubmit`, ainda não instalado.
- **Remover uma sessão do histórico:** o histórico fica em
  `~/.claude/projects/<pasta-do-projeto>/<id-da-sessao>.jsonl`. Apagar esse arquivo remove a cópia local.
  Por padrão ele é apagado sozinho após 30 dias (`cleanupPeriodDays`).

Qualquer exceção a esta política precisa ser autorizada **por escrito pelo usuário na conversa,
para aquela tarefa específica**, e nunca vale para dados pessoais sensíveis.
