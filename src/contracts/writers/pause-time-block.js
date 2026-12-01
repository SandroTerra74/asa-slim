const { validateTimeBlock } = require('../time-block');

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function parseDate(value) {
  if (!value) return null;
  const iso = new Date(value);
  if (!Number.isNaN(iso.getTime())) return iso;
  const match = String(value).match(/^(\d{2})\/(\d{2})\/(\d{4})[ T](\d{2}):(\d{2})/);
  if (!match) return null;
  return new Date(`${match[3]}-${match[2]}-${match[1]}T${match[4]}:${match[5]}:00`);
}

function calculateDurationHours(inicio, fim) {
  const start = parseDate(inicio);
  const end = parseDate(fim);
  if (!start || !end || end < start) return null;
  return Number(((end - start) / 3600000).toFixed(2));
}

function validatePauseTimeBlockCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('PAUSE_TIME_BLOCK_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  const blockId = requiredText(command.block_id, 'block_id');
  const eventoEm = requiredText(command.evento_em, 'evento_em');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (command.mode !== 'READ_ONLY_DRY_RUN') throw new Error('DRY_RUN_MODE_REQUIRED');
  return { operation_id: operationId, block_id: blockId, evento_em: eventoEm, observacao: command.observacao ?? null, requested_by: command.requested_by || 'operator-local' };
}

function validatePauseTimeBlockWriteCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('PAUSE_TIME_BLOCK_INVALID');
  return validatePauseTimeBlockCommand({ ...command, mode: 'READ_ONLY_DRY_RUN' });
}

function buildPausedBlock(current, eventoEm, observacao) {
  validateTimeBlock(current);
  if (current.status !== 'EM_ANDAMENTO') throw new Error('TIME_BLOCK_NOT_ACTIVE');
  const duracao = calculateDurationHours(current.inicio, eventoEm);
  if (duracao === null) throw new Error('TIME_BLOCK_DURATION_UNRESOLVED');
  return { ...current, status: 'PAUSADO', fim: eventoEm, duracao_horas: duracao, observacao: observacao ?? current.observacao };
}

module.exports = { calculateDurationHours, validatePauseTimeBlockCommand, validatePauseTimeBlockWriteCommand, buildPausedBlock };
