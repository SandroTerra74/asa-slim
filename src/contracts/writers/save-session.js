const { validateSession } = require('../session');

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateSaveSessionCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('SAVE_SESSION_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (command.mode !== 'READ_ONLY_DRY_RUN') throw new Error('DRY_RUN_MODE_REQUIRED');
  if (!command.payload || typeof command.payload !== 'object') throw new Error('PAYLOAD_REQUIRED');
  const input = command.payload;
  const session = {
    id: 'SESSION-CURRENT',
    id_origem: input.id_origem ?? 'asa-core.registry.session-state',
    schema_version: requiredText(input.schema_version, 'schema_version'),
    timestamp: requiredText(input.timestamp, 'timestamp'),
    estado: requiredText(input.estado, 'estado'),
    resumo: requiredText(input.resumo, 'resumo'),
    pendencias: input.pendencias || [],
    task_ativa: requiredText(String(input.task_ativa || ''), 'task_ativa'),
    snapshot: requiredText(input.snapshot, 'snapshot'),
    encoding: input.encoding ?? null,
    origem: input.origem || 'writer:save-session'
  };
  validateSession(session);
  return { operation_id: operationId, requested_by: command.requested_by || 'operator-local', session };
}

function validateSaveSessionWriteCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('SAVE_SESSION_INVALID');
  return validateSaveSessionCommand({ ...command, mode: 'READ_ONLY_DRY_RUN' });
}

module.exports = { validateSaveSessionCommand, validateSaveSessionWriteCommand };
