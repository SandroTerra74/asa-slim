const { validateTimeBlock } = require('../time-block');
const { calculateDurationHours } = require('./pause-time-block');

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateCloseTimeBlockCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('CLOSE_TIME_BLOCK_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  const blockId = requiredText(command.block_id, 'block_id');
  const eventoEm = requiredText(command.evento_em, 'evento_em');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (command.mode !== 'READ_ONLY_DRY_RUN') throw new Error('DRY_RUN_MODE_REQUIRED');
  return { operation_id: operationId, block_id: blockId, evento_em: eventoEm, observacao: command.observacao ?? null, requested_by: command.requested_by || 'operator-local' };
}

function validateCloseTimeBlockWriteCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('CLOSE_TIME_BLOCK_INVALID');
  return validateCloseTimeBlockCommand({ ...command, mode: 'READ_ONLY_DRY_RUN' });
}

function buildClosedBlock(current, eventoEm, observacao) {
  validateTimeBlock(current);
  if (current.status !== 'EM_ANDAMENTO') throw new Error('TIME_BLOCK_NOT_ACTIVE');
  const duracao = calculateDurationHours(current.inicio, eventoEm);
  if (duracao === null) throw new Error('TIME_BLOCK_DURATION_UNRESOLVED');
  return { ...current, status: 'CONCLUIDO', fim: eventoEm, duracao_horas: duracao, observacao: observacao ?? current.observacao };
}

module.exports = { validateCloseTimeBlockCommand, validateCloseTimeBlockWriteCommand, buildClosedBlock };
