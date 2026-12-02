# Auditor de manifestos de projetos v1

O `project-manifest-audit` é uma ferramenta somente leitura para depuração da
fonte do `asa-core`. Ele verifica:

- diretórios sem `manifest.json`;
- contrato e versão do manifesto;
- presença e coerência do `project.id`;
- divergência entre nome do diretório e identidade declarada;
- existência do `tasklist_path`.

O auditor apenas produz relatório. Não cria, altera ou remove manifestos e não
persiste resultados no SQLite do Slim.
