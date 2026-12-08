# WBS — Paridade operacional `asa-core` × `asa-slim`

**Data:** 08/12/2026
**Sem datas de execução:** a sequência depende das evidências e dos gates.
**Fonte de autoridade durante a análise:** `asa-core`.

## 0. Governança da comparação

### 0.1 Definir escopo

- usar o contrato `operational-capability-parity-v1`;
- separar capacidade operacional, administrativa e meramente visual;
- manter `asa-core` como fonte operacional.

### 0.2 Definir evidência

- caminho ou endpoint de origem;
- comando/writer equivalente;
- persistência e journal;
- resultado observável;
- teste, recibo ou aceite visual.

**Gate G0:** escopo, vocabulário e critério de classificação aprovados.

## 1. Inventário funcional

### 1.1 Projetos e status

- catálogo, aliases, quarentena e consulta;
- status operacional e administrativo;
- histórico e reclassificação humana.

### 1.2 Tasks

- registro, atualização, mudança de status e vínculo ao projeto;
- parent task, reconciliação e quarentena;
- relação com blocos e apontamentos.

### 1.3 Blocos de tempo e sessão

- abrir, pausar, retomar, fechar e suspender;
- sessão ativa, task ativa e alinhamento temporal;
- salvaguarda, close-day e replay.

### 1.4 Apontamentos

- registrar, editar, inativar e consultar;
- vínculo simples e múltiplo com tasks;
- conversão em task e seus efeitos.

### 1.5 Governança e integração

- journal, backup, sync, dry-run e rollback;
- fontes federadas e importações;
- autoridade, idempotência e auditoria.

### 1.6 Projeções

- Kanban, Daily, KI Viewer, relatórios e consulta de projetos;
- filtros, contagens, quarentena e atualização.

**Gate G1:** inventário sem capacidade crítica sem proprietário ou evidência.

## 2. Comparação de contratos

Para cada capacidade:

- mapear entrada, saída e efeitos persistidos;
- comparar validações e estados permitidos;
- comparar tratamento de erro e replay;
- classificar `PARIDADE`, `PARCIAL`, `DIVERGENTE`, `AUSENTE` ou
  `PENDENTE_EVIDENCIA`;
- registrar a decisão e o responsável pela resolução.

**Gate G2:** matriz de paridade revisada por domínio.

## 3. Validação comportamental

### 3.1 Cenários equivalentes

- executar cenários read-only primeiro;
- comparar resultados dos dois ambientes;
- testar casos normais, replay, erro e quarentena.

### 3.2 Cenários críticos

- troca de task ativa;
- pausa e retomada de bloco;
- close-day;
- conversão de apontamento;
- divergência de projeto/task;
- falha parcial e recuperação.

**Gate G3:** nenhuma divergência crítica sem decisão formal.

## 4. Plano de adaptação

Para cada item parcial ou divergente, escolher uma ação:

- adaptar `asa-slim`;
- adaptar o contrato comum;
- manter a capacidade no `asa-core`;
- declarar diferença aceita;
- descontinuar ou arquivar a capacidade.

Não implementar itens apenas porque aparecem na matriz; cada ação deve ter
escopo e aceite próprios.

**Gate G4:** backlog de adaptação priorizado e sem escopo implícito.

## 5. Operação assistida

- executar reconciliação incremental;
- comparar resultados por período de operação;
- monitorar journal, erros, replay e divergências;
- preservar `asa-core` como fallback.

**Gate G5:** operação assistida sem divergência crítica aberta.

## 6. Decisão de autoridade

- revisar a matriz final;
- confirmar capacidades transferíveis;
- registrar ADR de promoção, se aplicável;
- definir rollback e fonte de fallback;
- promover somente os domínios aprovados.

**Gate G6:** decisão explícita de autoridade por domínio.

## Critério de encerramento

O trabalho só termina quando cada capacidade crítica tiver:

- evidência nos dois ambientes;
- classificação;
- decisão de tratamento;
- teste ou aceite correspondente;
- proprietário operacional definido.
