# Inventário do domínio `core_governance`

`core_governance` não é tratado como um projeto operacional. É um domínio
estrutural do ASA, responsável por dados de governança que atravessam tasks,
waves e projetos.

## Fontes identificadas

- `dependencies.json`;
- `rastreabilidade-tickets-tasks.json`;
- `wave_bindings.json`.

## Regra de migração

Esses dados deverão receber contratos próprios de governança antes do cutover
produtivo. Não devem ser importados como `project` nem colocados em quarentena
como se fossem um projeto comum.

O diretório `nova_funcionalidade`, por sua vez, foi classificado como
`NAO_CLASSIFICADO_VAZIO` e permanece fora da migração até que sua finalidade
histórica seja identificada.
