# Gate do `project-manifest-audit`

**Data:** 02/12/2026  
**Gate:** `PROJECT_MANIFEST_AUDIT`  
**Estado:** ACEITO pelo operador

## Resultado

Foram analisados 40 diretórios sob `asa-core/registry/projects`:

- 12 projetos auditados sem achados;
- 21 diretórios sem manifesto, candidatos à quarentena;
- 5 manifestos incompletos, já preservados em quarentena;
- `core_governance` classificado como `GOVERNANCE_DOMAIN`;
- `nova_funcionalidade` classificado como `NAO_CLASSIFICADO_VAZIO`.

## Regras aceitas

- ausência de manifesto não autoriza inferência automática de identidade;
- diretórios com tasklist podem ser candidatos à quarentena;
- `core_governance` será tratado por contrato próprio de governança;
- `nova_funcionalidade` permanece fora da importação até esclarecimento;
- o auditor é somente leitura e não corrige fontes.

## Evidência

`reports/project-manifest-audit.json`.
