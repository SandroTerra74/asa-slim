const STATUSES = ['PLANEJADO', 'EM_ANDAMENTO', 'PAUSADO', 'CONCLUIDO', 'CANCELADO'];
const RECONCILIATION_STATUSES = ['NORMALIZADA', 'QUARENTENA'];

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateTask(task) {
  if (!task || typeof task !== 'object') throw new Error('TASK_INVALID');
  requiredText(String(task.id || ''), 'id');
  requiredText(task.projeto, 'projeto');
  requiredText(task.descricao, 'descricao');
  if (!STATUSES.includes(task.status)) throw new Error('STATUS_INVALID');
  if (task.reconciliacao_status !== undefined && !RECONCILIATION_STATUSES.includes(task.reconciliacao_status)) throw new Error('RECONCILIACAO_STATUS_INVALID');
  if (task.fase !== null && task.fase !== undefined && typeof task.fase !== 'string') throw new Error('FASE_INVALID');
  if (task.gate !== null && task.gate !== undefined && typeof task.gate !== 'string') throw new Error('GATE_INVALID');
  if (task.parent_task_id !== null && task.parent_task_id !== undefined && typeof task.parent_task_id !== 'string') throw new Error('PARENT_TASK_ID_INVALID');
  if (task.task_ids !== undefined && (!Array.isArray(task.task_ids) || new Set(task.task_ids).size !== task.task_ids.length)) throw new Error('TASK_IDS_INVALID');
  return task;
}

module.exports = { STATUSES, RECONCILIATION_STATUSES, validateTask };
