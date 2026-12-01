const { validateTimeBlock } = require('../time-block');

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateResumeTimeBlockCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('RESUME_TIME_BLOCK_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  const blockId = requiredText(command.block_id, 'block_id');
  const inicio = requiredText(command.inicio, 'inicio');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (command.mode !== 'READ_ONLY_DRY_RUN') throw new Error('DRY_RUN_MODE_REQUIRED');
  return { operation_id: operationId, block_id: blockId, inicio, observacao: command.observacao ?? null, requested_by: command.requested_by || 'operator-local' };
}

function validateResumeTimeBlockWriteCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('RESUME_TIME_BLOCK_INVALID');
  return validateResumeTimeBlockCommand({ ...command, mode: 'READ_ONLY_DRY_RUN' });
}

function buildResumedBlock(current, inicio, id, observacao) {
  validateTimeBlock(current);
  if (current.status !== 'PAUSADO') throw new Error('TIME_BLOCK_NOT_PAUSED');
  if (!current.fim) throw new Error('TIME_BLOCK_END_REQUIRED');
  const block = { id, id_origem: null, task_id: current.task_id, projeto: current.projeto, tarefa: current.tarefa, data: current.data, inicio, fim: null, status: 'EM_ANDAMENTO', duracao_horas: null, observacao: observacao ?? current.observacao, origem: 'writer:resume-time-block' };
  validateTimeBlock(block);
  return block;
}

module.exports = { validateResumeTimeBlockCommand, validateResumeTimeBlockWriteCommand, buildResumedBlock };
