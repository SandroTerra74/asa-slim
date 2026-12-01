# Gate dos writers de `time-block`

**Data:** 01/12/2026  
**Objeto:** `time-block`  
**Estado do gate:** ACEITO pelo operador

## Writers aceitos

- `register-time-block`: cria o período inicial;
- `pause-time-block`: encerra o período como `PAUSADO`;
- `resume-time-block`: abre novo período e preserva o anterior;
- `close-time-block`: encerra o período como `CONCLUIDO`;
- `suspend-time-block`: encerra excepcionalmente como `SUSPENSO`.

## Evidências

- contratos e dry-runs validados;
- persistência e replay idempotente validados;
- duração calculada nos encerramentos;
- IDs `TT-*` gerados sem sobrescrever históricos;
- task não alterada automaticamente pelos writers de bloco;
- session não alterada automaticamente;
- smoke test integrado aprovado.

## Limites

O gate valida o ciclo de blocos isoladamente. A coordenação de sessão,
retomada operacional e salvaguardas de governança será tratada no domínio
`session`.

## Próximo passo

Formalizar o contrato e o dry-run de `session`.
