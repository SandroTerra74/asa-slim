# Arquitetura do ASA Core Slim

## Objetivo

O `asa-slim` é a evolução incremental do ASA para uma aplicação local orientada
a web. Ele não substitui o `asa-core` nesta fase e não recebe dados históricos
sem uma migração aprovada.

## Princípios

1. O domínio não conhece HTTP, HTML ou detalhes do armazenamento.
2. A API recebe comandos e devolve contratos; o navegador não escreve arquivos.
3. Cada objeto tem uma fonte de verdade definida.
4. Journal, backup e validação acompanham toda mutação relevante.
5. Projeções como Kanban e Daily são derivadas, nunca fontes primárias.
6. A migração é incremental, reversível e preserva os identificadores legados.

## Domínios

| Domínio | Responsabilidade |
|---|---|
| `governance` | estado da sessão, operações, aprovação e auditoria |
| `work-records` | projetos, tasks, subtasks e apontamentos |
| `time` | blocos temporais e duração |
| `writers` | comandos de mutação e contratos de entrada/saída |
| `projections` | Kanban, Daily e relatórios derivados |

## Objetos migráveis

Os domínios organizam responsabilidades. A migração ocorre por objeto completo:

- `apontamento`: registro, writers, journal, API, formulário e testes;
- `task`: identidade, status, vínculos e projeções;
- `time-block`: início, pausa, retomada, encerramento e duração;
- `session`: estado operacional e transições de governança.

## Fluxo de dependências

```text
Web UI
  -> API
    -> caso de uso / writer
      -> objeto de domínio
        -> repository
          -> SQLite WASM
        -> journal e backup
    -> projeção derivada
```

## Fase atual

O protótipo implementa apenas o armazenamento e a API mínima de apontamentos.
As pastas desta arquitetura são contratos de organização; ainda não autorizam
migração do `asa-core` nem uso produtivo.
