# Processo GitFlow do ASA Core Slim

**Estado:** aprovado conceitualmente para implementação futura  
**Escopo:** evolução do repositório `asa-slim`  
**Aplicação imediata:** não; o fluxo atual permanece inalterado.

## Objetivo

Estabelecer um processo controlado para migrar objetos do `asa-core` para o
`asa-slim`, preservando histórico, gates, validações e possibilidade de
rollback.

## Branches

- `main`: versões estáveis, somente após gate aceito.
- `develop`: integração da próxima versão.
- `feature/<objeto>`: implementação isolada de um objeto ou capacidade.
- `release/<versão>`: preparação de uma versão integrada, quando necessário.
- `hotfix/<problema>`: correção urgente derivada de `main`.

O uso normal será enxuto: `main`, `develop` e branches `feature/*`. Branches
de release e hotfix serão criadas somente quando houver necessidade real.

## Fluxo por objeto

```text
feature/<objeto>
        ↓
develop
        ↓
release/<versão>   (opcional)
        ↓
main + tag
```

Cada objeto deverá ter seu próprio ciclo de implementação, contrato, dry-run,
writer, testes e gate de aceite antes de integrar-se à versão estável.

## Critérios mínimos de merge

Antes de integrar uma branch, devem existir:

1. testes automatizados executados;
2. dry-run aprovado, quando aplicável;
3. contrato documentado;
4. gate de aceitação registrado;
5. validação visual, quando houver ambiente visual;
6. commit ou merge identificável;
7. ausência de alterações não relacionadas.

## Regra de migração

O `asa-core` permanece como fonte operacional durante a migração. O `asa-slim`
recebe objetos por etapas, sem substituir automaticamente as fontes de origem.
Cada etapa deve declarar suas fontes, dependências, destino e estratégia de
reconciliação.

## Implementação futura

Quando o processo for ativado, a primeira ação será criar `develop` a partir
de `main`, registrar a convenção de nomes e definir a primeira branch
`feature/<objeto>` com seu respectivo gate.
