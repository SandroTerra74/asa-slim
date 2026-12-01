# Contrato do objeto `apontamento` — v1

**Estado:** contrato inicial do Slim  
**Compatibilidade:** `asa-core` `project_notes_schema.json`  
**Fonte operacional atual:** `registry/project_notes.json`

## 1. Finalidade

Um apontamento registra uma informação, observação ou nota de trabalho ligada
opcionalmente a um projeto e a uma task.

O apontamento não é:

- um bloco de tempo;
- uma task;
- um pedido de promoção automática;
- o histórico completo de alterações.

O campo `conteudo` representa o detalhamento textual do apontamento. Horários de
criação, atualização e conversão são metadados do registro; início e fim de
trabalho pertencem ao objeto `time-block`.

## 2. Entidade persistida

O schema formal está em [`apontamento.schema.json`](../../src/contracts/apontamento.schema.json).

Campos obrigatórios:

| Campo | Tipo | Regra |
|---|---|---|
| `id` | string | identificador `NOTE-YYYYMMDD-NNN` |
| `projeto` | string | projeto de origem |
| `titulo` | string | título não vazio |
| `conteudo` | string | detalhamento não vazio |
| `prioridade` | enum | `P0`, `P1`, `P2` ou `P3` |
| `status` | enum | estado do apontamento |
| `criado_em` | date-time | momento de criação |
| `origem` | string | painel, API, importação ou outra origem identificável |

Campos opcionais:

- `task_id`: vínculo contextual simples, mantido por compatibilidade;
- `task_ids`: vínculos históricos de conversão, únicos;
- `data_fim`: prazo, sem representar horário de trabalho;
- `atualizado_em`;
- `convertida_em`;
- `inativado_em`;
- `observacao`.

No Slim, `task_ids` será a relação histórica preferencial. `task_id` poderá ser
projetado como atalho quando houver um único vínculo.

## 3. Estados e transições

Estados suportados:

```text
ABERTA
  ├── RESOLVIDA
  ├── ARQUIVADA
  └── CONVERTIDA_EM_TASK
```

Regras:

- `ABERTA` permite edição conforme o contrato do writer;
- `ARQUIVADA` preserva o registro e exige motivo quando inativada;
- `CONVERTIDA_EM_TASK` é estado protegido e não deve voltar para `ABERTA`;
- uma nota convertida não pode ser convertida novamente;
- a conversão exige confirmação explícita e registra os `task_ids` resultantes;
- o journal registra a operação, mas não é incorporado ao conteúdo da nota.

## 4. Comandos

Os comandos não devem ser confundidos com a entidade persistida.

### Criar

```json
{
  "projeto": "core_governance",
  "task_id": null,
  "titulo": "Título",
  "conteudo": "Detalhamento",
  "prioridade": "P1",
  "data_fim": "2026-12-01",
  "operation_id": "register-apontamento-...",
  "requested_by": "operator"
}
```

### Editar

Requer `note_id`, `operation_id` e somente campos editáveis permitidos. A edição
não altera `id`, `criado_em`, `convertida_em` ou vínculos históricos.

### Inativar

Requer `note_id`, `operation_id` e uma observação. O resultado esperado é
`ARQUIVADA`, sem apagar o registro.

### Converter

Requer `note_id`, `inicio`, `operation_id` e confirmação explícita. É uma
operação multi-alvo que altera a nota, cria ou vincula task e registra a
governança. A conversão não cria automaticamente um bloco de tempo sem decisão
explícita do contrato de task.

## 5. Idempotência e auditoria

Cada comando mutável exige `operation_id` único e replay seguro:

```text
operation_id repetido com o mesmo resultado -> REPLAY
operation_id em operação incompleta -> bloqueio para reconciliação
```

O journal deve preservar:

- payload recebido;
- alvo e fonte de verdade;
- hashes antes e depois;
- backup e manifesto;
- transições da operação;
- resultado do writer;
- estado da sincronização.

O `operation_id` pertence ao comando e não deve ser persistido como campo
principal do apontamento.

## 6. Compatibilidade com o `asa-core`

O adapter de compatibilidade deve aceitar o formato em português usado pelo
`asa-core` e convertê-lo para o modelo interno do Slim. Durante a migração:

- IDs `NOTE-*` são preservados;
- datas e status originais são preservados;
- campos desconhecidos não são descartados silenciosamente;
- registros incompatíveis recebem `REQUIRES_REVIEW` no relatório de importação;
- nenhuma nota é apagada do `asa-core`.

O writer atual restringe a criação visual a prioridades `P0`–`P2`; o contrato do
Slim mantém `P3` por compatibilidade com o schema canônico. Essa diferença deve
ser tratada pelo adapter até que o comportamento seja formalmente uniformizado.

## 7. Fora do contrato v1

- usuário autor do apontamento;
- comentários encadeados;
- anexos;
- conversão automática baseada em conteúdo;
- sincronização federada automática;
- edição concorrente em tempo real.
