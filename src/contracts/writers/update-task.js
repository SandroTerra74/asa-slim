const { validateTask } = require('../task');

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

const EDITABLE_FIELDS = ['descricao', 'status', 'reconciliacao_status', 'tipo', 'tipo_fluxo', 'continuidade', 'fase', 'gate', 'wbs_id', 'parent_task_id', 'ticket_ref', 'data_inclusao', 'inicio', 'fim', 'observacao'];

function validateUpdateTaskCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('UPDATE_TASK_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  const taskId = requiredText(String(command.task_id || ''), 'task_id');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (command.mode !== 'READ_ONLY_DRY_RUN') throw new Error('DRY_RUN_MODE_REQUIRED');
  if (!command.payload || typeof command.payload !== 'object') throw new Error('PAYLOAD_REQUIRED');
  if (!Object.keys(command.payload).length) throw new Error('UPDATE_PAYLOAD_EMPTY');
  if (Object.keys(command.payload).some((field) => !EDITABLE_FIELDS.includes(field))) throw new Error('UPDATE_PAYLOAD_INVALID');
  return { operation_id: operationId, task_id: taskId, requested_by: command.requested_by || 'operator-local', payload: command.payload };
}

function buildUpdatedTask(current, payload) {
  const candidate = { ...current, ...payload, id: current.id, id_origem: current.id_origem, projeto: current.projeto, origem: current.origem };
  validateTask(candidate);
  return candidate;
}

module.exports = { EDITABLE_FIELDS, validateUpdateTaskCommand, buildUpdatedTask };
