const { validateTimeBlock } = require('../time-block');

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateRegisterTimeBlockCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('REGISTER_TIME_BLOCK_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (command.mode !== 'READ_ONLY_DRY_RUN') throw new Error('DRY_RUN_MODE_REQUIRED');
  if (!command.payload || typeof command.payload !== 'object') throw new Error('PAYLOAD_REQUIRED');
  const input = command.payload;
  const block = {
    id: input.id ? String(input.id) : null,
    id_origem: input.id_origem ?? null,
    task_id: requiredText(String(input.task_id || ''), 'task_id'),
    projeto: requiredText(input.projeto, 'projeto'),
    tarefa: input.tarefa ?? null,
    data: input.data ?? null,
    inicio: requiredText(input.inicio, 'inicio'),
    fim: input.fim ?? null,
    status: input.status || 'EM_ANDAMENTO',
    duracao_horas: input.duracao_horas ?? null,
    observacao: input.observacao ?? null,
    origem: input.origem || 'writer:register-time-block'
  };
  validateTimeBlock({ ...block, id: block.id || 'TT-DRY-RUN-000' });
  return { operation_id: operationId, requested_by: command.requested_by || 'operator-local', block };
}

function validateRegisterTimeBlockWriteCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('REGISTER_TIME_BLOCK_INVALID');
  return validateRegisterTimeBlockCommand({ ...command, mode: 'READ_ONLY_DRY_RUN' });
}

module.exports = { validateRegisterTimeBlockCommand, validateRegisterTimeBlockWriteCommand };
