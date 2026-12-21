# Promoção de `resume:salvage` no `asa-slim`

Data: 14/12/2026  
Origem: promoção do contrato no `asa-core`

## Aceite visual

Aceite visual do operador confirmado em 14/12/2026. A tela de Governança exibiu o painel de contexto de retomada, task explícita, salvaguarda, próxima ação, `execution_authorized: false` e `writes=0`.

## Resultado do gate

Gate de promoção read-only aprovado. A promoção mutável permanece fora do escopo e exige contrato, fixture, regressão e aceite próprios.

## Escopo

O Slim passa a consumir o contrato de `resume:salvage` por um executor local read-only em `/api/executors/resume-salvage`.

O executor resolve a task explícita ou, na ausência dela, a task ativa da sessão. Ele consulta sessão, task, continuidade e blocos, retornando a salvaguarda e a próxima ação. Nenhuma fonte é alterada e `writes` permanece vazio.

## Fronteiras

- `resume:salvage` não abre bloco;
- `resume:salvage` não altera task ou sessão;
- `retomar:task` continua sendo o executor de abertura de bloco;
- a implementação não promove o writer mutável do Slim;
- a compatibilidade é mantida com o contrato ativo do `asa-core`.

## Evidência inicial

`node scripts/smoke-resume-salvage.js` aprovou três cenários: task da sessão, task explícita e task inexistente. O smoke confirmou `writes=[]`.

## Próximo gate

Executar o servidor Slim com uma base SQLite isolada, validar a rota HTTP e realizar aceite visual do painel Slim antes de qualquer promoção mutável.
