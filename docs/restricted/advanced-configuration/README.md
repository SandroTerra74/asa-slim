# Central de Configuracoes Avancadas

Area restrita planejada para consulta das regras e configuracoes dos processos do ASA Core Slim.

## Objetivo

Organizar, em uma superficie separada do painel operacional comum, as definicoes que exigem conhecimento tecnico ou privilegio de operador:

- contratos e versoes;
- estados, codigos e severidades;
- regras de frescor e deduplicacao;
- autoridades e fontes canonicas;
- dependencias e gates de promocao;
- configuracoes projetadas pelo `asa-core`;
- referencias documentais e evidencias de validacao.

## Regra de autoridade

O `asa-core` permanece como fonte canonica. O Slim somente consulta e exibe configuracoes projetadas; nao cria uma segunda fonte de verdade.

## Regra de acesso

Esta pasta documenta a area, mas nao implementa seguranca. A protecao efetiva devera ocorrer no servidor, com:

- identidade autenticada;
- perfil e escopo autorizados;
- rejeicao server-side de acesso nao autorizado;
- auditoria de leitura e de qualquer alteracao futura;
- ausencia de segredos na resposta e no armazenamento.

Uma protecao somente por rota visual, botao oculto ou JavaScript nao atende ao requisito.

## Primeira fase

A primeira fase e somente documental e read-only. Nao autoriza:

- edicao de configuracoes;
- ativacao de writers;
- alteracao de autoridade;
- armazenamento de credenciais;
- sondagem direta pelo Slim.

## Referencias

- `asa-core/governance/adrs/ADR-097.md`
- `asa-core/projects/asa_core_slim/1-Documentacao/Planejamento/dicionario-codigos-listener-2026-12-23.md`
- contrato `listener-diagnostic/v1`
