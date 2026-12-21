# Cenários de aceite — executor `retomar:task` v1

**Data:** 09/12/2026  
**Estado:** proposta de teste; não executada  
**Contrato:** `docs/contracts/retomar-task-v1.md`

| ID | Cenário | Estado inicial | Resultado esperado | Persistência |
|---|---|---|---|---|
| RT-01 | Retomada válida | task pausada, salvaguarda presente, nenhum bloco aberto | novo bloco, task `EM_ANDAMENTO`, sessão alinhada | `COMMITTED` |
| RT-02 | Replay | mesmo `operation_id` de RT-01 | mesma resposta, sem novo bloco | `REPLAY` |
| RT-03 | Task inexistente | task ausente na fonte autoritativa | erro explícito | nenhuma |
| RT-04 | Task concluída | task `CONCLUIDO` | rejeição de elegibilidade | nenhuma |
| RT-05 | Salvaguarda ausente | task pausada sem continuidade | rejeição `SALVAGE_REQUIRED` | nenhuma |
| RT-06 | Outro bloco aberto | bloco ativo de qualquer task | rejeição `ACTIVE_BLOCK_EXISTS` | nenhuma |
| RT-07 | Sessão ativa sem bloco | sessão `ATIVO`, ponteiro contextual, nenhum bloco | retomada válida; ausência de bloco é observação | `COMMITTED` |
| RT-08 | Sessão divergente | bloco aberto em task diferente do foco | rejeição `SESSION_ALIGNMENT_BLOCKED` | nenhuma |
| RT-09 | Falha antes da mutação | preflight ou backup falha | journal de falha, sem alteração | `FAILED` |
| RT-10 | Falha parcial | escrita de task/bloco/sessão interrompida | `WRITE_PARTIAL_FAILURE`, hashes e backup preservados | `SALVAGE_BLOCKED` |
| RT-11 | Sync pendente | mutação concluída, sync indisponível | recibo replayável, sem duplicação | `SYNC_PENDING` |
| RT-12 | Bloco anterior fechado | bloco pausado da mesma task | novo bloco; bloco anterior preservado | `COMMITTED` |

## Critérios comuns

- nenhum cenário pode criar dois blocos abertos;
- nenhum replay pode alterar duração ou histórico;
- nenhuma projeção pode ser fonte de autoridade;
- toda falha deve ser auditável por `operation_id`;
- o teste deve verificar task, bloco, sessão, continuidade, journal e projeção;
- nenhum teste deve usar a fonte produtiva do `asa-core` para escrita.

## Próxima ação

Materializar fixtures isoladas e um dry-run do executor. A implementação persistente somente deve ser iniciada após aceite deste contrato e dos cenários.

