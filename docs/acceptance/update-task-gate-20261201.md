# Gate do `update-task`

**Data:** 01/12/2026  
**Objeto:** `task`  
**Estado do gate:** ACEITO pelo operador

## Escopo aceito

- contrato e dry-run `update-task` validados;
- campos protegidos (`id`, `id_origem`, projeto e origem) preservados;
- atualização persistente de descrição e metadados validada;
- primeira execução com `COMMITTED`;
- repetição com `REPLAY`;
- journal operacional persistido;
- smoke test aprovado.

## Limites

Este gate não cobre ainda regras de transição temporal, abertura ou fechamento
de blocos. Essas responsabilidades permanecem nos writers de `time-block` e
`session`.

## Próximo passo

Definir o contrato de mudança de status da task, mantendo separadas as ações de
status e as operações de tempo.
