# Estratégia de migração

## Ordem

1. inventariar fontes de verdade e dependências;
2. importar em modo somente leitura/simulação;
3. comparar contagens e identificadores;
4. migrar um objeto-piloto;
5. validar API, UI, journal e projeções;
6. aprovar a migração do próximo objeto.

## Regras

- nenhum arquivo do `asa-core` é sobrescrito pelo importador;
- IDs e datas originais são preservados;
- registros ambíguos recebem `REQUIRES_REVIEW`;
- toda importação produz relatório e pode ser repetida idempotentemente;
- o `asa-slim` só se torna fonte operacional após aceite explícito.

## Primeiro piloto

O primeiro piloto será o objeto `apontamento`, porque seus writers já possuem
contratos e cenários visuais conhecidos. A conversão não será feita nesta etapa.
