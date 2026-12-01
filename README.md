# ASA Core Slim — protótipo

Protótipo isolado para validar a base técnica do `ASA Core Slim` sem alterar o
`asa-core` atual.

## Objetivo desta etapa

- usar SQLite via `sql.js`/WebAssembly;
- manter a escrita atrás de um repositório;
- expor uma API HTTP mínima;
- validar criação e leitura de apontamentos;
- não importar nem modificar o histórico ainda.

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
