# Gate do `change-task-status`

**Data:** 01/12/2026  
**Objeto:** `task`  
**Estado do gate:** ACEITO pelo operador

## Escopo aceito

- matriz de transições formalizada;
- dry-run validado sem persistência;
- writer persistente validado;
- `COMMITTED` e `REPLAY` confirmados;
- transições inválidas e estados terminais protegidos;
- transição para `EM_ANDAMENTO` protegida pela existência de bloco aberto da
  mesma task;
- nenhuma alteração automática em `time_block` ou `session`;
- smoke test aprovado.

## Limites

Este gate cobre apenas o status da task. Operações de início, pausa, retomada e
encerramento pertencem aos writers de `time-block` e às regras de `session`.

## Próximo passo

Formalizar o contrato de `time-block`, começando pelo dry-run do ciclo temporal.
