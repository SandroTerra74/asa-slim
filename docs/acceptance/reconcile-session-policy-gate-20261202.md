# Gate da política de `reconcile-session`

**Data:** 02/12/2026  
**Objeto:** `session`  
**Gate:** `RECONCILE_SESSION_POLICY`  
**Estado:** ACEITO pelo operador

## Evidência visual aceita

O dry-run retornou:

- `status: RECONCILED`;
- `policy.decision: RECONCILED`;
- `persisted: false`;
- task ativa `20261201001` encontrada;
- bloco ativo alinhado: `TT-20261202-001`;
- nenhum mismatch detectado.

## Política aceita

- qualquer divergência produz decisão `BLOCKED`;
- `auto_correction` permanece `false`;
- nenhum bloco é reassociado automaticamente;
- nenhuma task é criada automaticamente;
- nenhum status de task ou sessão é alterado pelo dry-run;
- a remediação exige operação, autorização e journal próprios.

## Limites

Este gate aprova a classificação e a política de remediação do diagnóstico.
Não aprova um writer corretivo automático. A criação de tal writer permanece
uma decisão posterior e deverá ter contrato independente.
