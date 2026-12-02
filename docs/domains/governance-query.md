# Consulta do domínio `core_governance`

O endpoint `GET /api/governance` e a tela `/governance` consultam o snapshot
versionado de governança. A visualização inclui dependências, itens e ações de
rastreabilidade e vínculos de waves.

A consulta é somente leitura e indica `persisted: false`. O snapshot preserva
as referências das fontes do `asa-core`; não cria uma nova autoridade nem
permite alteração dos vínculos.
