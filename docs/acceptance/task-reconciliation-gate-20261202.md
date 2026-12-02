# Gate de reconciliação das tasks

**Gate:** `TASK_RECONCILIATION`  
**Data:** 02/12/2026  
**Estado:** ACEITO pelo operador

## Resultado no escopo migrado

- 272 tasks analisadas;
- 17 projetos persistidos;
- 0 findings;
- 0 órfãos de parent task;
- task ativa `20261201001` vinculada a `asa_core_slim`;
- bloco ativo correspondente: `TT-20261202-002`;
- 7 tasks em quarentena preservadas.

## Limite de escopo

253 tasks pertencem a projetos ainda não migrados. Elas foram classificadas
como `PROJECT_MIGRATION_PENDING`, não como erro, e permanecem fora da
reconciliação estrutural até que seus projetos sejam importados ou colocados
formalmente em quarentena.

## Política aceita

- dry-run somente leitura;
- nenhuma autocorreção;
- task `EM_ANDAMENTO` exige bloco aberto;
- projeto ausente é observação enquanto a migração do projeto não ocorrer;
- conflitos de parent, bloco ou origem permanecem findings até tratamento.
