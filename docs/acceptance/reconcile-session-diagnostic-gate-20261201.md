# Gate diagnóstico do `reconcile-session`

**Data:** 01/12/2026  
**Objeto:** `session`  
**Estado do gate:** ACEITO pelo operador

## Escopo aceito

- contrato de reconciliação somente leitura validado;
- comparação entre sessão, task ativa e blocos ativos validada;
- estados `RECONCILED` e `REQUIRES_REVIEW` definidos;
- códigos de divergência retornados sem correção automática;
- `persisted: false` confirmado;
- smoke test aprovado.

## Limites

Este gate não escolhe fonte vencedora e não corrige divergências. Uma correção
persistente exigirá contrato próprio, motivo, autorização explícita e journal.

## Próximo passo

Definir a política de remediação para cada código de divergência antes de criar
qualquer writer corretivo.
