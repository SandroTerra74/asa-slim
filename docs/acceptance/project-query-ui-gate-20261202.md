# Gate visual da consulta de projetos

**Data:** 02/12/2026  
**Objeto:** `project`  
**Gate:** `PROJECT_QUERY_UI`  
**Estado:** ACEITO pelo operador

## Validação visual

Tela validada em `/projects`:

- consulta geral exibiu 17 projetos;
- 12 projetos normalizados foram exibidos;
- cinco registros em quarentena foram exibidos;
- filtro `QUARENTENA` retornou exatamente cinco registros;
- cards de quarentena receberam destaque visual;
- ID técnico, `id_origem`, manifesto e tasklist foram exibidos;
- nenhuma ação de mutação ou correção foi disponibilizada.

## Limites

Este gate aprova somente a visualização read-only. Não autoriza edição,
criação, conclusão ou reparação de projetos.
