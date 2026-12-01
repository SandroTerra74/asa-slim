# Inventario inicial de projections — 01/12/2026

## Regra de fronteira

`projection` e uma camada derivada. Kanban, Daily, `ki_viewer` e relatorios
nao sao fontes primarias de task, bloco temporal, sessao ou apontamento.

## Projecoes observadas

| Projecao | Fontes principais | Consumidor | Forma atual |
|---|---|---|---|
| Kanban | tasklist, time tracking, project notes | operador | HTML com leitura de endpoints e arquivos |
| Daily | tasklist, apontamentos, time tracking, daily planner | operador | Markdown materializado por `render-daily.ps1` |
| KI Viewer | tasklist, time tracking, session-state | analise e controles operacionais | HTML com leitura de arquivos e endpoints |
| Relatorios | tasklist e time tracking | acompanhamento de horas/governanca | scripts derivados |

## Direcao para o Slim

O Slim deve expor uma camada de consulta que componha os repositories de
`task`, `time-block`, `session` e `apontamento`. A primeira etapa nao deve
persistir uma copia paralela dessas visoes. O contrato deve definir consultas
derivadas, origem dos dados, timestamp da leitura e eventuais inconsistencias.

O inventario detalhado e reproduzivel esta em
`reports/projection-inventory-20261201.json`.
