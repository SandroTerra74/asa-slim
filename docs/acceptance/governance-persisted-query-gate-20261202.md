# Gate da consulta persistida de Governança

**Gate:** `GOVERNANCE_PERSISTED_QUERY`  
**Data:** 02/12/2026  
**Estado:** ACEITO pelo operador

## Evidência validada

A tela `/governance` foi validada após reinicialização do servidor e passou a
ler diretamente o SQLite persistido. Os badges e registros exibidos mantêm as
contagens aceitas:

- dependências: 1;
- itens de rastreabilidade: 15;
- ações: 9;
- vínculos de waves: 4.

## Política confirmada

A consulta permanece read-only. O snapshot JSON continua como evidência de
importação, enquanto as tabelas `governance_*` são a fonte de leitura da
projeção visual.
