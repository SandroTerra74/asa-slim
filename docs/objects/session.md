# Objeto: session

Objeto de governanca que representa o estado operacional da sessao, sem
assumir o estado temporal de uma task.

## Inventario inicial — 01/12/2026

A fonte observada e o singleton `asa-core/registry/session-state.json`. Ela
mantem o ponteiro da sessao atual, nao um historico de sessoes. O registro
observado contem versao do schema, timestamp, estado operacional, resumo,
pendencias, `task_ativa`, referencia a snapshot narrativo e indicacao de
encoding.

## Contrato v1

O contrato em `src/contracts/session.js` representa somente o estado corrente
com o ID fixo `SESSION-CURRENT`. A tabela `sessions` usa esse ID como chave
primaria e armazena `pendencias` como JSON.

O repositorio oferece `save` e `getCurrent`. Ainda nao ha importador de
transicoes, historico, journal ou writers de pause/resume/close. Esses itens
serao definidos apos o inventario das transicoes e fontes correlatas.
