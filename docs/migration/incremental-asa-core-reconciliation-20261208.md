# Reconciliacao incremental asa-core -> asa-slim

## Objetivo

Registrar o procedimento para quando novas tasks forem criadas no `asa-core`
enquanto o trabalho alterna entre o `asa-core` e o `asa-slim`.

## Fluxo

1. Gerar a simulacao da fonte atual do `asa-core`:

   `node scripts/import-tasks.js --source <asa-core>/registry/master_tasklist.json --report reports/import-tasks-current-YYYYMMDD.json`

2. Comparar a simulacao com o SQLite.
3. Persistir apenas tasks ausentes; IDs existentes devem resultar em `REPLAY`.
4. Nao sobrescrever tasks existentes automaticamente.
5. Atualizar o inventario e o estado de reconciliacao.
6. Executar o preflight relacional.
7. Bloquear a migracao de schema se houver órfãos.

## Exemplo desta rodada

- task nova encontrada: `20261202001`;
- projeto: `api_reversa_correios`;
- resultado: 1 task persistida e 271 replays;
- tasks no SQLite após importacao: 273;
- tasks somente na fonte: 0;
- órfãos no preflight relacional: 0.

## Regra de segurança

O Slim e consumidor reconciliado enquanto o `asa-core` permanece fonte
operacional. A reconciliacao incremental nao promove o SQLite a fonte
canônica, nao altera o `asa-core` e nao sobrescreve divergencias sem gate.
