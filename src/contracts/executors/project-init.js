const { validateProject } = require('../project');
const { validateTask } = require('../task');

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateProjectInitCommand(command = {}) {
  requiredText(String(command.operation_id || ''), 'operation_id');
  const inputProject = command.project || {};
  const projectId = requiredText(String(inputProject.id || inputProject.project_id || ''), 'project_id');
  const projectName = requiredText(String(inputProject.name || ''), 'project_name');
  const project = {
    id: projectId, id_origem: inputProject.id_origem ?? null, reconciliacao_status: 'NORMALIZADA',
    name: projectName, type: inputProject.type || 'operational', status: inputProject.status || 'PLANEJADO',
    priority: inputProject.priority ?? 'P3', flow_type: inputProject.flow_type ?? null,
    manifest_path: inputProject.manifest_path || `registry/projects/${projectId}/manifest.json`,
    tasklist_path: inputProject.tasklist_path || `registry/projects/${projectId}/tasklist.json`,
    scope_path: inputProject.scope_path || `projects/${projectId}/1-Documentacao/Escopo/README.md`,
    observations: Array.isArray(inputProject.observations) ? inputProject.observations : [], origem: 'executor:project-init'
  };
  validateProject(project);
  const inputTask = command.initial_task || {};
  const taskId = requiredText(String(inputTask.id || ''), 'initial_task_id');
  const task = {
    id: taskId, id_origem: inputTask.id_origem ?? taskId, reconciliacao_status: 'NORMALIZADA', projeto: projectId, project_id: projectId,
    descricao: requiredText(String(inputTask.descricao || `Inicializar projeto ${projectName}`), 'initial_task_description'),
    status: inputTask.status || 'PLANEJADO', tipo: inputTask.tipo || 'CANONICA', tipo_fluxo: inputTask.tipo_fluxo || project.flow_type || null,
    continuidade: inputTask.continuidade || 'TEMPORARIA', fase: inputTask.fase || 'F0', gate: inputTask.gate || 'demanda_classificada',
    wbs_id: inputTask.wbs_id ?? null, parent_task_id: null, ticket_ref: inputTask.ticket_ref ?? null,
    data_inclusao: inputTask.data_inclusao || new Date().toLocaleDateString('pt-BR'), inicio: inputTask.inicio || null, fim: null,
    origem: 'executor:project-init', observacao: inputTask.observacao ?? null
  };
  validateTask(task);
  return { operation_id: String(command.operation_id), requested_by: command.requested_by || 'operator-local', project, task };
}

module.exports = { validateProjectInitCommand };
