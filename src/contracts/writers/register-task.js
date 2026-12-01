const { validateTask } = require('../task');

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateRegisterTaskCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('REGISTER_TASK_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (command.mode !== 'READ_ONLY_DRY_RUN') throw new Error('DRY_RUN_MODE_REQUIRED');
  if (!command.payload || typeof command.payload !== 'object') throw new Error('PAYLOAD_REQUIRED');
  const input = command.payload;
  const task = {
    id: requiredText(String(input.id || ''), 'id'),
    id_origem: input.id_origem ?? null,
    reconciliacao_status: input.reconciliacao_status || 'NORMALIZADA',
    projeto: requiredText(input.projeto, 'projeto'),
    descricao: requiredText(input.descricao, 'descricao'),
    status: input.status || 'PLANEJADO',
    tipo: input.tipo ?? null,
    tipo_fluxo: input.tipo_fluxo ?? null,
    continuidade: input.continuidade ?? null,
    fase: input.fase ?? null,
    gate: input.gate ?? null,
    wbs_id: input.wbs_id ?? null,
    parent_task_id: input.parent_task_id ?? null,
    ticket_ref: input.ticket_ref ?? null,
    data_inclusao: input.data_inclusao ?? null,
    inicio: input.inicio ?? null,
    fim: input.fim ?? null,
    origem: input.origem || 'writer:register-task',
    observacao: input.observacao ?? null
  };
  validateTask(task);
  return { operation_id: operationId, requested_by: command.requested_by || 'operator-local', task };
}

function validateRegisterTaskWriteCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('REGISTER_TASK_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  const dryRunCommand = { ...command, mode: 'READ_ONLY_DRY_RUN' };
  const normalized = validateRegisterTaskCommand(dryRunCommand);
  normalized.task.origem = command.payload.origem || 'writer:register-task';
  return normalized;
}

module.exports = { validateRegisterTaskCommand, validateRegisterTaskWriteCommand };
