# Objeto: session

## Inventário inicial — 01/12/2026

A fonte observada é o singleton `asa-core/registry/session-state.json`. Ela
mantém o ponteiro da sessão atual, não um histórico de sessões. O registro
observado contém versão do schema, timestamp, estado operacional, resumo,
pendências, `task_ativa`, referência a snapshot narrativo e indicação de
encoding.

Neste estágio, `session` será tratado como objeto de governança. Seu contrato
não deve duplicar `task` nem `time-block`: `task_ativa` é apenas uma referência
ao contexto corrente. Histórico, journal, pause/resume/close e reconciliação
serão definidos depois do inventário das transições e fontes correlatas.

Objeto de governança que representa o estado operacional da sessão, sem assumir
o estado temporal de uma task.
