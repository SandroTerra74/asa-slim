const { ProjectRepository } = require('../objects/project/project-repository');

class ProjectQueryService {
  constructor(store) { this.repository = new ProjectRepository(store); }

  query(input = {}) {
    const limit = Number(input.limit || 100);
    const projects = this.repository.list().filter((project) =>
      (!input.status || project.status === input.status) &&
      (!input.reconciliacao_status || project.reconciliacao_status === input.reconciliacao_status)
    );
    const items = projects.slice(0, limit);
    return {
      projection_id: 'projects', generated_at: new Date().toISOString(),
      filters: { status: input.status || null, reconciliacao_status: input.reconciliacao_status || null, limit },
      items,
      summary: { total_projects: projects.length, normalized_projects: projects.filter((project) => project.reconciliacao_status === 'NORMALIZADA').length, quarantined_projects: projects.filter((project) => project.reconciliacao_status === 'QUARENTENA').length },
      diagnostics: { returned_project_count: items.length, truncated: projects.length > items.length },
      source_refs: ['projects']
    };
  }
}

module.exports = { ProjectQueryService };
