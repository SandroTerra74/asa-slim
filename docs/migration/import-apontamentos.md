# Importador de apontamentos

O importador executa o primeiro piloto de migração do `asa-core` para o
`asa-slim` em modo somente leitura/simulação.

## Garantias

- não grava no `asa-core`;
- não grava no SQLite do `asa-slim`;
- preserva o identificador legado no relatório;
- valida cada registro contra o contrato `apontamento-v1`;
- classifica incompatibilidades como `REQUIRES_REVIEW`;
- produz um relatório repetível para auditoria.

## Execução

```text
npm run import:apontamentos
```

Por padrão, o comando lê o fixture controlado do Organizer. Uma fonte
específica pode ser informada:

```text
node scripts/import-apontamentos.js --source caminho/para/project_notes.json --report reports/meu-relatorio.json
```

O resultado é salvo em `reports/import-apontamentos-simulation.json`.
Somente registros classificados como `READY` poderão avançar para uma etapa
posterior de importação; nenhum registro é persistido nesta fase.
