function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateReconcileSessionCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('RECONCILE_SESSION_INVALID');
  const operationId = requiredText(command.operation_id, 'operation_id');
  if (operationId.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (command.mode !== 'READ_ONLY_DRY_RUN') throw new Error('DRY_RUN_MODE_REQUIRED');
  return { operation_id: operationId, requested_by: command.requested_by || 'operator-local' };
}

module.exports = { validateReconcileSessionCommand };
