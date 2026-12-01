const { validateRegisterTaskCommand } = require('../contracts/writers/register-task');

class RegisterTaskDryRun {
  constructor({ tasks }) { this.tasks = tasks; }

  preview(command) {
    const normalized = validateRegisterTaskCommand(command);
    const existing = this.tasks?.get(normalized.task.id);
    if (existing) throw new Error('TASK_ID_ALREADY_EXISTS');
    return {
      mode: 'READ_ONLY_DRY_RUN',
      writer: 'register-task',
      operation_id: normalized.operation_id,
      requested_by: normalized.requested_by,
      persisted: false,
      would_create: true,
      task: normalized.task,
      source_refs: ['contracts/task-v1', 'tasks']
    };
  }
}

module.exports = { RegisterTaskDryRun };
