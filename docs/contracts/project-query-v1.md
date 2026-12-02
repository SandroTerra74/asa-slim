# Consulta de projetos v1

## Endpoint

```text
GET /api/projects
```

Filtros opcionais:

- `status`: status operacional do projeto;
- `reconciliacao_status`: `NORMALIZADA` ou `QUARENTENA`;
- `limit`: limite de itens retornados.

A consulta é somente leitura. Inclui os projetos normalizados e os registros
em quarentena, identificando-os pelo campo `reconciliacao_status`.
