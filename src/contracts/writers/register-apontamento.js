function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateRegisterApontamentoCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('REGISTER_APONTAMENTO_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  const payload = command.payload;
  if (!payload || typeof payload !== 'object') throw new Error('PAYLOAD_REQUIRED');
  requiredText(payload.projeto, 'projeto');
  requiredText(payload.titulo, 'titulo');
  requiredText(payload.conteudo ?? payload.detalhes, 'conteudo');
  return { operation_id: operationId, requested_by: command.requested_by || 'operator-local', payload };
}

module.exports = { validateRegisterApontamentoCommand };
