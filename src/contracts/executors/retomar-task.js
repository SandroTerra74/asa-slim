function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateRetomarTaskCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('RETOMAR_TASK_INVALID');
  const operation_id = requiredText(command.operation_id, 'operation_id');
  if (operation_id.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (command.mode !== 'READ_ONLY_DRY_RUN') throw new Error('DRY_RUN_MODE_REQUIRED');
  return {
    operation_id,
    task_id: requiredText(command.task_id, 'task_id'),
    inicio: requiredText(command.inicio, 'inicio'),
    requested_by: command.requested_by || 'operator-local',
    observacao: command.observacao ?? null
  };
}

module.exports = { validateRetomarTaskCommand };
