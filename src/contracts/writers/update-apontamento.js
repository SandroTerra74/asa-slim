function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateUpdateApontamentoCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('UPDATE_APONTAMENTO_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  const noteId = requiredText(command.note_id, 'note_id');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (!/^NOTE-\d{8}-\d{3}$/.test(noteId)) throw new Error('NOTE_ID_INVALID');
  const payload = command.payload;
  if (!payload || typeof payload !== 'object') throw new Error('PAYLOAD_REQUIRED');
  const allowed = ['titulo', 'conteudo', 'detalhes', 'prioridade', 'data_fim', 'task_id', 'task_ids', 'observacao'];
  if (Object.keys(payload).some((field) => !allowed.includes(field))) throw new Error('UPDATE_PAYLOAD_INVALID');
  if (!allowed.some((field) => Object.prototype.hasOwnProperty.call(payload, field))) throw new Error('UPDATE_PAYLOAD_EMPTY');
  if (payload.titulo !== undefined) requiredText(payload.titulo, 'titulo');
  if (payload.conteudo !== undefined || payload.detalhes !== undefined) requiredText(payload.conteudo ?? payload.detalhes, 'conteudo');
  if (payload.task_id !== undefined && payload.task_id !== null && typeof payload.task_id !== 'string') throw new Error('TASK_ID_INVALID');
  if (payload.task_ids !== undefined && (!Array.isArray(payload.task_ids) || new Set(payload.task_ids).size !== payload.task_ids.length)) throw new Error('TASK_IDS_INVALID');
  return { operation_id: operationId, note_id: noteId, requested_by: command.requested_by || 'operator-local', payload };
}

module.exports = { validateUpdateApontamentoCommand };
