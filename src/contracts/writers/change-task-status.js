const { STATUSES, validateTask } = require('../task');

const ALLOWED_TRANSITIONS = {
  PLANEJADO: ['EM_ANDAMENTO', 'CANCELADO'],
  EM_ANDAMENTO: ['PAUSADO', 'CONCLUIDO', 'CANCELADO'],
  PAUSADO: ['EM_ANDAMENTO', 'CANCELADO'],
  CONCLUIDO: [],
  CANCELADO: []
};

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateChangeTaskStatusCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('CHANGE_TASK_STATUS_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  const taskId = requiredText(String(command.task_id || ''), 'task_id');
  const status = requiredText(command.status, 'status');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (command.mode !== 'READ_ONLY_DRY_RUN') throw new Error('DRY_RUN_MODE_REQUIRED');
  if (!STATUSES.includes(status)) throw new Error('STATUS_INVALID');
  return { operation_id: operationId, task_id: taskId, status, observacao: command.observacao ?? null, requested_by: command.requested_by || 'operator-local' };
}

function validateChangeTaskStatusWriteCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('CHANGE_TASK_STATUS_INVALID');
  return validateChangeTaskStatusCommand({ ...command, mode: 'READ_ONLY_DRY_RUN' });
}

function buildStatusChange(current, status, observacao) {
  validateTask(current);
  if (current.status === status) throw new Error('TASK_STATUS_UNCHANGED');
  if (!ALLOWED_TRANSITIONS[current.status].includes(status)) throw new Error('TASK_STATUS_TRANSITION_INVALID');
  return { ...current, status, observacao: observacao ?? current.observacao };
}

module.exports = { ALLOWED_TRANSITIONS, validateChangeTaskStatusCommand, validateChangeTaskStatusWriteCommand, buildStatusChange };
