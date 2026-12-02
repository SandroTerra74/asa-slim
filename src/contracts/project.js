const STATUSES = ['PLANEJADO', 'EM_ANDAMENTO', 'PAUSADO', 'CONCLUIDO', 'CANCELADO', 'DRAFT'];
const RECONCILIATION_STATUSES = ['NORMALIZADA', 'QUARENTENA'];

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateProject(project) {
  if (!project || typeof project !== 'object') throw new Error('PROJECT_INVALID');
  requiredText(project.id, 'id');
  requiredText(project.name, 'name');
  requiredText(project.type, 'type');
  if (!STATUSES.includes(project.status)) throw new Error('PROJECT_STATUS_INVALID');
  requiredText(project.manifest_path, 'manifest_path');
  requiredText(project.tasklist_path, 'tasklist_path');
  if (!RECONCILIATION_STATUSES.includes(project.reconciliacao_status || 'NORMALIZADA')) throw new Error('PROJECT_RECONCILIACAO_STATUS_INVALID');
  if (project.scope_path !== null && project.scope_path !== undefined && typeof project.scope_path !== 'string') throw new Error('SCOPE_PATH_INVALID');
  if (project.priority !== null && project.priority !== undefined && typeof project.priority !== 'string') throw new Error('PRIORITY_INVALID');
  if (project.flow_type !== null && project.flow_type !== undefined && typeof project.flow_type !== 'string') throw new Error('FLOW_TYPE_INVALID');
  if (!Array.isArray(project.observations)) throw new Error('OBSERVATIONS_ARRAY_REQUIRED');
  return project;
}

module.exports = { STATUSES, RECONCILIATION_STATUSES, validateProject };
