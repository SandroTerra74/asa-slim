# Consulta do dominio `core_governance`

O endpoint `GET /api/governance` e a tela `/governance` consultam as quatro
tabelas persistidas do dominio de Governanca. A visualizacao inclui
dependencias, itens e acoes de rastreabilidade e vinculos de waves.

A consulta e somente leitura. O snapshot JSON permanece como evidencia de
importacao e auditoria; a fonte de leitura operacional desta tela e o SQLite.
Os registros preservam `id_origem`, `origem`, `snapshot_ref` e o payload de
origem para reprocessamento controlado.
