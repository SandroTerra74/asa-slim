'use strict';

class ProjectStatusQueryService {
  constructor(store) { this.store = store; }

  query({ status = null, administrative_status = null, limit = 100 } = {}) {
    const items = this.store.listProjectStatusStates().filter((item) => (!status || item.status === status) && (!administrative_status || item.administrative_status === administrative_status)).slice(0, limit);
    return { projection_id: 'project-status', generated_at: new Date().toISOString(), read_only: true, summary: { total: items.length, waiting_review: items.filter((item) => item.administrative_status === 'WAITING_REVIEW').length, reviewed: items.filter((item) => item.administrative_status === 'REVIEWED').length }, items, source_refs: ['project_status_state'] };
  }

  history(projectId) { return { project_id: projectId, read_only: true, items: this.store.listProjectStatusHistory(projectId), source_refs: ['project_status_history'] }; }
}

module.exports = { ProjectStatusQueryService };
