# Triagem read-only das divergências WBS — `core_governance`

Data: 2026-12-18 17:24

## Resultado

- Estado da projeção: `WBS_INVALID`;
- tasks analisadas: 97;
- tasks classificadas na árvore: 34;
- tasks preservadas fora da árvore: 63;
- grupos de WBS duplicada: 11;
- tasks com conflito estrutural por duplicidade: 43;
- tasks sem WBS: 20;
- pais órfãos detectados: 0.
- contexto observado: `active_task_id=20261201001`, sem bloco ativo; esse
  contexto não foi usado para classificar a WBS.

## Maiores concentrações

| WBS | Tasks associadas |
|---|---:|
| `2.5.11.5` | 10 |
| `1.0` | 10 |
| `3.0` | 4 |
| `1.3` | 3 |
| `2.5` | 3 |
| `0.0` | 3 |
| `2.5.11.9` | 2 |
| `2.5.11.2` | 2 |
| `1.1` | 2 |
| `3.8` | 2 |
| `2.5.9` | 2 |

## Interpretação controlada

As duplicidades não autorizam escolher uma task como representante nem
redistribuir WBS por texto, data ou descrição. O visualizador apenas sinaliza
o conflito e preserva as tasks envolvidas.

As 20 tasks sem WBS permanecem sem classificação. Não há evidência suficiente
para atribuir uma WBS automaticamente.

Não foram encontrados pais órfãos nesta consulta. A ausência de
`parent_task_id` continua significando ausência de hierarquia explícita; os
códigos pontuados da WBS não foram convertidos em árvore.

## Próxima decisão necessária

Para corrigir, a fonte canônica precisa informar, para cada grupo duplicado:

1. se o código representa uma atividade agregadora ou uma task individual;
2. quais tasks devem manter o código;
3. quais tasks devem receber outro WBS aprovado;
4. quais relações `parent_task_id` devem ser persistidas;
5. quais 20 tasks continuarão sem WBS por decisão explícita.

Este documento é apenas inventário e triagem. Não houve mutação no Slim nem
no `asa-core`.

