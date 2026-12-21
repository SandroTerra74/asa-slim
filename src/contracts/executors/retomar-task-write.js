const { validateRetomarTaskCommand } = require('./retomar-task');

function validateRetomarTaskWriteCommand(command) {
  if (!command || typeof command !== 'object') throw new Error('RETOMAR_TASK_INVALID');
  if (command.mode && command.mode !== 'WRITE') throw new Error('WRITE_MODE_REQUIRED');
  return validateRetomarTaskCommand({ ...command, mode: 'READ_ONLY_DRY_RUN' });
}

module.exports = { validateRetomarTaskWriteCommand };
