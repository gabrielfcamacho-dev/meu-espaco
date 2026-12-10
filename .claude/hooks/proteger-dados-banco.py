#!/usr/bin/env python3
"""
Hook PreToolUse — proteção de dados do banco (LGPD).

Bloqueia o Claude e seus subagentes de LER DADOS do banco de dados.
A ESTRUTURA (schema, migrations, models, `artisan db:show/db:table`,
`artisan migrate --pretend`) continua permitida.

Política completa: SEGURANCA-DADOS.md (raiz do projeto)

Saída: JSON com permissionDecision "deny" quando bloqueia; nada quando permite.
Em caso de erro interno, BLOQUEIA (fail-closed).
"""
import json
import re
import sys

POLITICA = "SEGURANCA-DADOS.md"

# Arquivos que contêm dados reais do banco, dumps ou credenciais.
ARQUIVOS_PROIBIDOS = re.compile(
    r"""(
        \.sqlite3?(-wal|-shm|-journal)?$ |
        \.db(-wal|-shm|-journal)?$ |
        \.(dump|bak|backup)$ |
        \.sql\.(gz|bz2|xz|zip)$ |
        (^|/)\.env(\.(?!example$)[^/]+)?$ |          # .env, .env.production... (permite .env.example)
        (^|/)(dump|backup)[^/]*\.sql$                # dump.sql, backup_2024.sql
    )""",
    re.IGNORECASE | re.VERBOSE,
)

# Mesmo padrão, para procurar dentro de um comando de shell.
ARQUIVOS_PROIBIDOS_NO_COMANDO = re.compile(
    r"""(
        [^\s'"]*\.sqlite3?(-wal|-shm|-journal)?\b |
        [^\s'"]*\.db(-wal|-shm|-journal)?\b |
        [^\s'"]*\.(dump|bak|backup)\b |
        [^\s'"]*\.sql\.(gz|bz2|xz|zip)\b |
        (^|[\s'"/=<])\.env(\.(?!example\b)[\w.-]+)?(?=$|[\s'";|&)]) |
        (^|[\s'"/=<])(dump|backup)[^\s'"/]*\.sql\b
    )""",
    re.IGNORECASE | re.VERBOSE,
)

# Comandos de shell que leem ou alteram dados do banco.
COMANDOS_PROIBIDOS = [
    (r"\b(mysql|mariadb|psql|pgcli|mycli|litecli|sqlcmd|mongo|mongosh|redis-cli|usql|duckdb)\b",
     "cliente de banco de dados"),
    (r"\b(mysqldump|mariadb-dump|pg_dump|pg_dumpall|mongodump|mongoexport)\b(?!.*(--no-data|-d\b|--schema-only|-s\b))",
     "dump com dados (use apenas --no-data / --schema-only)"),
    (r"\bartisan\s+tinker\b", "artisan tinker (executa consultas arbitrárias)"),
    (r"\bartisan\s+db(\s|$|;|&|\|)", "artisan db (abre o cliente do banco)"),
    (r"\bartisan\s+db:(seed|wipe)\b", "artisan db:seed/db:wipe (altera dados)"),
    (r"\bartisan\s+migrate(:(fresh|refresh|reset|rollback))?\b(?!.*--pretend)",
     "artisan migrate sem --pretend (altera o banco; gere o SQL com --pretend)"),
    (r"\bartisan\s+model:show\b.*--(json)?\b(?=.*\bcounts?\b)", "artisan model:show com contagem"),
    (r"\bartisan\s+queue:(work|listen)\b", "execução de jobs que acessam dados"),
    (r"\b(PDO|DB::|->(select|table|statement|unprepared)\s*\(|Eloquent|::(all|find|first|where|get|pluck|paginate)\s*\()",
     "código PHP que consulta o banco"),
    (r"\bsqlite3\b(?!.*\s['\"]?\.(schema|tables|indexes|fullschema)\b)",
     "sqlite3 fora de .schema/.tables/.indexes"),
    (r"\bsqlite3\b.*\b(select|insert|update|delete|pragma\s+\w+\s*=|\.dump|\.output|\.once|\.mode|\.import)\b",
     "sqlite3 lendo ou alterando dados"),
]
COMANDOS_PROIBIDOS = [(re.compile(p, re.IGNORECASE | re.DOTALL), d) for p, d in COMANDOS_PROIBIDOS]

SQLITE_SO_ESTRUTURA = re.compile(
    r"""sqlite3\s+(-readonly\s+)?[^\s;|&<>`$()]+\s+['"]?\.(schema|tables|indexes|fullschema)(\s+[\w%]+)?['"]?""",
    re.IGNORECASE,
)

# Ferramentas MCP que executam consultas (ex.: Laravel Boost "database-query").
MCP_PROIBIDO = re.compile(
    r"(query|execute[_-]?sql|run[_-]?sql|sql[_-]?(exec|run|query)|tinker|read[_-]?(rows|table|data)|select)",
    re.IGNORECASE,
)
MCP_PERMITIDO = re.compile(r"(schema|structure|tables?[_-]?list|list[_-]?tables|describe)", re.IGNORECASE)


def negar(motivo: str) -> None:
    print(json.dumps({
        "hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": (
                f"BLOQUEADO pela política de proteção de dados (LGPD) — {motivo}. "
                f"Claude e seus agentes podem ver apenas a ESTRUTURA do banco "
                f"(migrations, models, `php artisan db:show`, `php artisan db:table <tabela>`, "
                f"`php artisan migrate --pretend`). Se precisar de dados ou de alterar o banco, "
                f"gere o SQL, mostre-o ao usuário e peça que ELE execute. Veja {POLITICA}."
            ),
        }
    }, ensure_ascii=False))
    sys.exit(0)


def checar_caminho(caminho: str) -> None:
    if caminho and ARQUIVOS_PROIBIDOS.search(caminho.rstrip("/")):
        negar(f"acesso a arquivo de dados/credenciais: {caminho}")


def main() -> None:
    try:
        entrada = json.load(sys.stdin)
    except Exception:
        negar("não foi possível validar a chamada (entrada inválida)")
        return

    ferramenta = entrada.get("tool_name", "") or ""
    args = entrada.get("tool_input", {}) or {}

    if ferramenta in ("Bash", "PowerShell", "Monitor"):
        comando = args.get("command", "") or ""
        # Exceção: comando único "sqlite3 <arquivo> .schema|.tables|.indexes|.fullschema"
        # (sem encadear outros comandos, redirecionar ou ler stdin).
        if SQLITE_SO_ESTRUTURA.fullmatch(comando.strip()):
            return
        for padrao, descricao in COMANDOS_PROIBIDOS:
            if padrao.search(comando):
                negar(descricao)
        m = ARQUIVOS_PROIBIDOS_NO_COMANDO.search(comando)
        if m:
            negar(f"comando referencia arquivo de dados/credenciais: {m.group(0).strip()}")
        return

    if ferramenta in ("Read", "Edit", "Write", "NotebookEdit"):
        checar_caminho(args.get("file_path") or args.get("notebook_path") or "")
        return

    if ferramenta in ("Grep", "Glob"):
        checar_caminho(args.get("path", "") or "")
        for chave in ("glob", "pattern"):
            valor = args.get(chave, "") or ""
            if ferramenta == "Glob" or chave == "glob":
                if re.search(r"\.(sqlite3?|db|dump|bak)\b|(^|/)\.env\b(?!\.example)", valor, re.I):
                    negar(f"busca em arquivos de dados/credenciais: {valor}")
        return

    if ferramenta.startswith("mcp__"):
        nome = ferramenta.split("__", 2)[-1]
        if MCP_PROIBIDO.search(nome) and not MCP_PERMITIDO.search(nome):
            negar(f"ferramenta MCP que consulta dados: {ferramenta}")
        return


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except Exception as e:  # fail-closed
        negar(f"erro interno do hook ({e.__class__.__name__})")
