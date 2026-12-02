const { validateProject } = require('../../contracts/project');

class ProjectRepository {
  constructor(store) { this.store = store; }

  create(input) {
    const project = {
      id: String(input.id), id_origem: input.id_origem ?? null,
      reconciliacao_status: input.reconciliacao_status || 'NORMALIZADA',
      name: input.name, type: input.type, status: input.status,
      priority: input.priority ?? null, flow_type: input.flow_type ?? null,
      manifest_path: input.manifest_path, tasklist_path: input.tasklist_path,
      scope_path: input.scope_path ?? null, observations: input.observations ?? [],
      origem: input.origem || 'api'
    };
    validateProject(project);
    return this.store.insertProject(project);
  }

  get(id) { return this.store.getProject(String(id)); }
  list() { return this.store.listProjects(); }
}

module.exports = { ProjectRepository };
