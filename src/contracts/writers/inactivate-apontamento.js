function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateInactivateApontamentoCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('INACTIVATE_APONTAMENTO_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  const noteId = requiredText(command.note_id, 'note_id');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (!/^NOTE-\d{8}-\d{3}$/.test(noteId)) throw new Error('NOTE_ID_INVALID');
  const motivo = requiredText(command.motivo ?? command.observacao, 'motivo');
  return { operation_id: operationId, note_id: noteId, motivo, requested_by: command.requested_by || 'operator-local' };
}

module.exports = { validateInactivateApontamentoCommand };
