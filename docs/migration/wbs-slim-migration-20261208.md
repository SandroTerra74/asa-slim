# WBS — Migração federada do ASA Core Slim

**Data:** 08/12/2026  
**Princípio:** migrar por domínio, preservar fontes e aceitar cada gate separadamente.  
**Sem datas:** a sequência depende dos resultados de reconciliação.

## 0. Governança e baseline

### 0.1 Fonte e autoridade

- Confirmar `asa-core` como fonte operacional durante a migração.
- Manter `asa-slim` como destino/protótipo até aceite explícito.
- Registrar inventários, recibos, decisões e aceites.

### 0.2 Segurança da migração

- Garantir dry-run antes de cada importação.
- Preservar IDs e datas.
- Usar `REQUIRES_REVIEW`/`QUARENTENA` sem corrigir por inferência.
- Validar replay, journal e possibilidade de descarte/rollback.

## 1. Projetos e status — concluído

### 1.1 Catálogo

- Migrar 40 projetos canônicos.
- Preservar 3 aliases históricos.
- Marcar lacunas como `QUARENTENA`.

### 1.2 Status

- Persistir `project_status_state`.
- Persistir `project_status_history`.
- Manter `WAITING_REVIEW` sem bloquear demais domínios.

### 1.3 Consulta e aceite

- API read-only.
- Tela `/project-status`.
- Aceite visual do catálogo e do status.

## 2. Tasks — próximo domínio

### 2.1 Inventário de identidade

- Comparar 165 tasks da fonte com 272 registros do SQLite.
- Identificar duplicidades, aliases, tasks órfãs e divergências de projeto.

### 2.2 Contrato e reconciliação

- Confirmar campos obrigatórios e valores legados.
- Separar status da task de status do projeto.
- Produzir relatório de diferenças.

### 2.3 Importação controlada

- Importar somente após o dry-run aprovado.
- Preservar tasks ambíguas em quarentena.
- Validar consulta e writers isolados.

## 3. Blocos de tempo

### 3.1 Inventário temporal

- Comparar 487 blocos da fonte com 477 no SQLite.
- Comparar ID, task, projeto, início, fim, status e duração.

### 3.2 Contrato

- Manter a distinção conceitual `ABERTO`/`FECHADO`.
- Preservar valores operacionais históricos até mapeamento aprovado.
- Validar no máximo um bloco aberto.

### 3.3 Importação e aceites

- Importar divergências somente após relatório aprovado.
- Validar register, pause, resume e close em dry-run.

## 4. Sessão e continuidade

### 4.1 Reconciliação

- Comparar `session-state`, task ativa e bloco aberto.
- Preservar salvaguarda e histórico de retomada.

### 4.2 Contrato de transições

- Abrir, pausar, retomar e fechar sem confundir sessão, task e bloco.
- Definir journal, replay e falhas parciais.

### 4.3 Aceite

- Validar diagnóstico read-only.
- Só depois avaliar writers coordenados.

## 5. Apontamentos

- Comparar os 16 registros de `project_notes.json` com SQLite.
- Validar criação, edição, inativação e conversão separadamente.
- Manter conversão fora do primeiro aceite se cruzar task e journal.

## 6. Governança e projeções

### 6.1 Journal e sincronização

- Confirmar operação, idempotência, backup, replay e recibo.
- Definir coordenador de sync sem substituir a fonte prematuramente.

### 6.2 Projeções

- Recalcular Kanban, Daily, relatórios e viewers a partir dos contratos reconciliados.
- Separar status operacional, status administrativo e atividade diária.

### 6.3 Aceite visual final

- Validar filtros, contagens, quarentena e histórico.
- Tratar `NÃO RESOLVIDO` como melhoria visual, não como novo status operacional.

## 7. Reclassificação futura

- Consultar Redmine e outras fontes externas.
- Registrar evidência, responsável, data e justificativa.
- Alterar `WAITING_REVIEW` para `REVIEWED` somente após decisão humana.
- Não bloquear a migração dos demais domínios.

## Critério geral de avanço

Cada domínio só avança quando possuir: inventário, dry-run, relatório de diferenças, decisão de tratamento das lacunas, importação controlada e aceite próprio. Nenhum domínio deve ser considerado migrado apenas porque sua tabela existe no SQLite.
