function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateConvertApontamentoCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('CONVERT_APONTAMENTO_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  const noteId = requiredText(command.note_id, 'note_id');
  const inicio = requiredText(command.inicio, 'inicio');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (!/^NOTE-\d{8}-\d{3}$/.test(noteId)) throw new Error('NOTE_ID_INVALID');
  if (command.confirm !== true) throw new Error('CONFIRMATION_REQUIRED');
  if (command.task_id !== undefined && command.task_id !== null && typeof command.task_id !== 'string') throw new Error('TASK_ID_INVALID');
  return { operation_id: operationId, note_id: noteId, inicio, task_id: command.task_id || null, requested_by: command.requested_by || 'operator-local' };
}

module.exports = { validateConvertApontamentoCommand };
