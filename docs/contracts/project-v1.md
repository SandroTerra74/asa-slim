# Contrato do `project` v1

O contrato inicial é somente de inventário e importação em dry-run. Não há
writer de criação, alteração ou conclusão de projetos nesta etapa.

```json
{
  "id": "asa_core_slim",
  "name": "ASA Core Slim",
  "type": "interno",
  "status": "EM_ANDAMENTO",
  "priority": "P2",
  "flow_type": "NOVA_FUNCIONALIDADE",
  "manifest_path": "registry/projects/asa_core_slim/manifest.json",
  "tasklist_path": "registry/projects/asa_core_slim/tasklist.json",
  "scope_path": null,
  "observations": []
}
```

O importador preserva o ID original. Registros incompletos são persistidos
somente como `QUARENTENA`; quando não há ID no manifesto, a chave técnica
`QUARENTENA:<diretório>` é usada, sem ser considerada identidade canônica.
O `id_origem` desses casos preserva o caminho do manifesto como referência
técnica, não como identidade do projeto.
