function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function validateCloseDayCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('CLOSE_DAY_INVALID');
  const operation_id = requiredText(command.operation_id, 'operation_id');
  if (operation_id.length > 120) throw new Error('OPERATION_ID_INVALID');
  if (command.mode !== 'READ_ONLY_DRY_RUN') throw new Error('DRY_RUN_MODE_REQUIRED');
  return {
    operation_id,
    requested_by: command.requested_by || 'operator-local',
    data_fechamento: requiredText(command.data_fechamento, 'data_fechamento'),
    observacao: command.observacao ?? null
  };
}

module.exports = { validateCloseDayCommand };
