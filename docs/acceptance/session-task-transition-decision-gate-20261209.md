# Gate de decisão — transição sessão, task e bloco

**Data:** 09/12/2026  
**Task:** `20261201001`  
**Artefato aceito:** `docs/architecture/session-task-transition-decision-20261209.md`  
**Estado:** ACEITO pelo operador

## Decisão aceita

O operador leu e aceitou a definição conceitual que:

- separa a autoridade da sessão, task, bloco, continuidade e journal;
- considera válida uma sessão `ATIVO` sem bloco aberto;
- mantém o bloco como evidência do intervalo temporal efetivamente trabalhado;
- exige que `retomar:task` abra um novo bloco e coordene os objetos relacionados;
- mantém o dry-run de reconciliação como somente leitura;
- exige journal, backup, hashes, replay e reconciliação para operações compostas;
- não permite autocorreção por inferência nem transferência silenciosa de autoridade.

## Limite do aceite

Este aceite aprova a definição e o direcionamento do próximo gate. Não autoriza:

- implementação de writer;
- alteração de schema;
- migração de dados;
- promoção do Slim como fonte operacional;
- alteração da autoridade do `asa-core`.

## Próximo gate

Definir o contrato executável do executor composto de `retomar:task` e seus cenários de teste: sucesso, replay, falha antes da mutação, falha parcial e sync pendente.

