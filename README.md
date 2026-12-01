# ASA Core Slim — protótipo

Protótipo isolado para validar a base técnica do `ASA Core Slim` sem alterar o
`asa-core` atual.

## Objetivo desta etapa

- usar SQLite via `sql.js`/WebAssembly;
- manter a escrita atrás de um repositório;
- expor uma API HTTP mínima;
- validar criação e leitura de apontamentos;
- não importar nem modificar o histórico ainda.

## Estrutura formal

O projeto é organizado por domínios e objetos migráveis:

```text
src/
├── domains/
│   ├── governance/
│   ├── work-records/
│   ├── time/
│   ├── writers/
│   └── projections/
└── objects/
    ├── apontamento/
    ├── task/
    ├── time-block/
    └── session/
```

Os domínios definem fronteiras de responsabilidade. A migração ocorre por
objetos completos, incluindo contratos, dependências, writers, journal,
projeções e testes.

A decisão arquitetural está documentada em
`docs/architecture/asa-slim-architecture.md` e a migração em
`docs/architecture/migration-strategy.md`.

## Executar

Na pasta deste projeto:

```text
npm install
npm run smoke
npm start
```

API disponível em `http://localhost:8788`.

Endpoints do protótipo:

- `GET /health`
- `GET /api/apontamentos`
- `POST /api/apontamentos`

Exemplo de criação:

```json
{
  "projeto": "core_governance",
  "titulo": "Teste do ASA Core Slim",
  "detalhes": "Registro isolado do protótipo"
}
```

## Limites

Este protótipo não substitui o `asa-core`, não migra dados e não deve ser usado
como fonte operacional. A decisão de estruturação do projeto será feita após o
smoke test.
