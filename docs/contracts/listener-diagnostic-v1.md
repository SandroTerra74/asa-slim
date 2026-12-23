# Projecao `listener-diagnostic/v1` no Slim

## Responsabilidade

O `asa-core` executa a sondagem e classifica o listener. O `asa-slim` apenas consome um envelope derivado, calcula idade/frescor para apresentacao e nao executa TCP, endpoint de saude ou leitura detalhada.

## Fluxo operacional

```mermaid
flowchart LR
    A[Alvo cadastrado no Core] --> B[Core executa TCP e endpoint de saude]
    B --> C{Classificacao normativa}
    C -->|LISTENING| D[Envelope listener-diagnostic/v1]
    C -->|UNAVAILABLE| D
    C -->|DIAGNOSTIC_INCONCLUSIVE| D
    C -->|PERMISSION_LIMITED| D
    D --> E[Projecao read-only]
    E --> F[ASA Slim consulta GET /api/projections/listener-diagnostic]
    F --> G[Tela /listener exibe status, codigo, severidade e frescor]
    G --> H[Sem sondagem e sem writes no Slim]
```

O fluxo deixa explícito que a sondagem ocorre uma única vez no Core; o Slim não reclassifica nem duplica o diagnóstico.

## API read-only

```text
GET /api/projections/listener-diagnostic
```

Resposta principal:

- `projection_id: listener-diagnostic`;
- `item`: envelope `listener-diagnostic/v1` produzido pelo Core;
- `freshness`: idade e limite de cinco minutos;
- `read_only: true`;
- `writes: []`;
- `source_refs` com a autoridade do Core.

## Tela de aceite

```text
GET /listener
```

A tela exibe status, severidade, codigo, servico, endpoint, frescor, fonte, contrato e quantidade de writes. Nao possui controles de mutacao.

## Limites

- o arquivo local utilizado neste piloto e um snapshot de projecao, nao uma fonte canonica;
- a importacao/atualizacao do snapshot deve ser feita por fluxo de integracao controlado;
- o Slim nao persiste historico do listener;
- a ausencia ou desatualizacao da projecao nao deve ser convertida em `UNAVAILABLE` do listener.
