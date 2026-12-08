# Contrato da matriz de paridade operacional v1

**Status:** PROPOSTA
**Data:** 08/12/2026
**Escopo:** comparação funcional entre `asa-core` e `asa-slim`

## Objetivo

Estabelecer uma comparação verificável entre as capacidades operacionais dos
dois ambientes antes de qualquer decisão de promoção do `asa-slim` como fonte
canônica.

A matriz compara comportamento e responsabilidade, não apenas a existência de
arquivos ou tabelas.

## Unidade de comparação

Cada linha representa uma capacidade observável. A análise deve registrar:

- domínio e capacidade;
- comando, writer, API ou rotina equivalente em cada ambiente;
- leitura, escrita ou ambos;
- fonte de autoridade;
- persistência utilizada;
- regras de validação e idempotência;
- consumidores e projeções;
- cobertura e divergências;
- evidência reproduzível;
- decisão de tratamento.

## Classificação

| Classificação | Significado |
|---|---|
| `PARIDADE` | Mesmo resultado operacional e mesmas salvaguardas relevantes. |
| `PARCIAL` | A capacidade existe, mas faltam cenários, validações ou consumidores. |
| `DIVERGENTE` | Os ambientes possuem comportamento ou autoridade diferentes. |
| `AUSENTE` | A capacidade existe em apenas um ambiente. |
| `N/A` | Não se aplica ao escopo comparado. |
| `PENDENTE_EVIDENCIA` | Não há evidência suficiente para classificar. |

## Regras de autoridade

1. Durante a migração, `asa-core` permanece fonte operacional.
2. `asa-slim` é comparado como consumidor reconciliado e candidato à operação.
3. Uma tabela ou endpoint equivalente não prova paridade.
4. Diferenças não devem ser corrigidas por inferência.
5. Cada divergência deve resultar em decisão: manter, adaptar, bloquear,
   descontinuar ou aceitar como diferença explícita.
6. A matriz não autoriza, por si só, a transferência de autoridade.

## Escopo mínimo

- projetos e status;
- tasks;
- blocos de tempo;
- sessão ativa e continuidade;
- apontamentos;
- governança, journal e replay;
- importação, reconciliação e salvaguarda;
- projeções, painéis e consultas.

## Critério de promoção

Nenhum domínio poderá ser promovido enquanto houver capacidade crítica em
`AUSENTE`, `DIVERGENTE` ou `PENDENTE_EVIDENCIA` sem decisão formal registrada.

Capacidades administrativas, históricas ou futuras podem permanecer fora da
operação do Slim, desde que isso esteja explicitamente documentado.
