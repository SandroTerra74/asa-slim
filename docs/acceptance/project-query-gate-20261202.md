# Gate da consulta de projetos

**Data:** 02/12/2026  
**Objeto:** `project`  
**Gate:** `PROJECT_QUERY`  
**Estado:** ACEITO pelo operador

## Endpoint validado

```text
GET /api/projects
GET /api/projects?reconciliacao_status=QUARENTENA
```

## Resultado aceito

- consulta geral retornou 17 projetos;
- 12 projetos foram identificados como `NORMALIZADA`;
- filtro `QUARENTENA` retornou os cinco registros incompletos;
- chaves técnicas e `id_origem` foram exibidos;
- caminhos inválidos foram preservados para depuração;
- consulta permaneceu somente leitura.

## Limites

Este gate aprova somente a consulta read-only. Não autoriza edição, criação,
conclusão ou reparação automática de projetos.
