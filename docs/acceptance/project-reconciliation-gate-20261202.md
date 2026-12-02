# Gate de reconciliação do `project`

**Data:** 02/12/2026  
**Objeto:** `project`  
**Gate:** `PROJECT_RECONCILIATION`  
**Estado:** ACEITO pelo operador

## Resultado

O inventário encontrou 17 manifestos no `asa-core`:

- 12 reconciliados;
- 5 classificados como `REQUIRES_REVIEW`;
- nenhum ID duplicado;
- nenhum projeto persistido no SQLite do Slim.

Todos os manifestos foram preservados como evidência. Os casos incompletos não
foram corrigidos por inferência.

## Casos pendentes

- `#1126`: identidade contratual ausente;
- `SIMULADO-01`: identidade contratual ausente e `tasklist_path` inválido;
- `TESTE001`: identidade contratual ausente;
- `fixture-repair-positive`: contrato do manifesto não declarado;
- `fixture-repair-positive-02`: contrato do manifesto não declarado.

## Evidências

- `reports/import-projects-simulation.json`;
- `reports/reconcile-projects.json`;
- smoke test: `OK`.

## Limites

Este gate aprova o contrato inicial e a reconciliação somente leitura. Não
autoriza persistência de projetos nem writers de criação, edição ou conclusão.
Os cinco casos pendentes permanecem fora do conjunto reconciliado até análise
específica.
